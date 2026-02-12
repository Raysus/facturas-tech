using Invoices.Api.Data;
using Invoices.Api.Dtos;
using Invoices.Api.Models;
using Invoices.Api.Seed; // para usar RecalculateInvoiceComputedFields
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Invoices.Api.Controllers;

[Authorize]
[ApiController]
[Route("api/[controller]")]
public class InvoicesController : ControllerBase
{
    private readonly AppDbContext _db;

    public InvoicesController(AppDbContext db)
    {
        _db = db;
    }

    // GET /api/invoices/search?number=31&invoiceStatus=Issued&paymentStatus=Overdue&includeInconsistent=false
    [HttpGet("search")]
    public async Task<ActionResult<List<InvoiceListDto>>> Search(
        [FromQuery] int? number,
        [FromQuery] string? invoiceStatus,
        [FromQuery] string? paymentStatus,
        [FromQuery] bool includeInconsistent = false,
        CancellationToken ct = default)
    {
        InvoiceStatus? parsedInvoiceStatus = null;
        PaymentStatus? parsedPaymentStatus = null;

        if (!string.IsNullOrWhiteSpace(invoiceStatus))
        {
            if (!Enum.TryParse<InvoiceStatus>(invoiceStatus, ignoreCase: true, out var s))
                return BadRequest($"invoiceStatus inválido. Usa: {string.Join(", ", Enum.GetNames<InvoiceStatus>())}");
            parsedInvoiceStatus = s;
        }

        if (!string.IsNullOrWhiteSpace(paymentStatus))
        {
            if (!Enum.TryParse<PaymentStatus>(paymentStatus, ignoreCase: true, out var p))
                return BadRequest($"paymentStatus inválido. Usa: {string.Join(", ", Enum.GetNames<PaymentStatus>())}");
            parsedPaymentStatus = p;
        }

        var q = _db.Invoices
    .AsNoTracking()
    .Include(i => i.Customer)
    .Include(i => i.CreditNotes)
    .Include(i => i.Payments)
    .AsQueryable();

        if (!includeInconsistent)
            q = q.Where(i => !i.IsInconsistent);

        if (number is not null)
            q = q.Where(i => i.InvoiceNumber == number.Value);

        if (parsedInvoiceStatus is not null)
            q = q.Where(i => i.InvoiceStatus == parsedInvoiceStatus.Value);

        if (parsedPaymentStatus is not null)
            q = q.Where(i => i.PaymentStatus == parsedPaymentStatus.Value);

        // 🔥 Traemos a memoria y calculamos sums en cliente (LINQ to Objects)
        var invoices = await q
            .OrderByDescending(i => i.InvoiceDate)
            .ToListAsync(ct);

        var results = invoices.Select(i =>
        {
            var creditNotesTotal = i.CreditNotes.Sum(cn => cn.Amount);
            var paidTotal = i.Payments.Sum(p => p.Amount);
            var balance = Math.Max(0m, i.TotalAmount - creditNotesTotal - paidTotal);

            return new InvoiceListDto(
                i.InvoiceNumber,
                i.InvoiceDate,
                i.Customer.Name,
                i.TotalAmount,
                creditNotesTotal,
                paidTotal,
                balance,
                i.InvoiceStatus,
                i.PaymentStatus,
                i.PaymentDueDate,
                i.IsInconsistent
            );
        }).ToList();

        return Ok(results);

    }

    // POST /api/invoices/{invoiceNumber}/credit-notes
    [HttpPost("{invoiceNumber:int}/credit-notes")]
    public async Task<ActionResult> CreateCreditNote(
        [FromRoute] int invoiceNumber,
        [FromBody] CreateCreditNoteRequest req,
        CancellationToken ct = default)
    {
        if (req.Amount <= 0)
            return BadRequest("Amount debe ser > 0.");

        var invoice = await _db.Invoices
      .AsSplitQuery()
      .Include(i => i.CreditNotes)
      .Include(i => i.Payments)
      .FirstOrDefaultAsync(i => i.InvoiceNumber == invoiceNumber, ct);
        if (invoice is null) return NotFound("Factura no encontrada.");

        if (invoice.IsInconsistent)
            return BadRequest("No se puede emitir Nota de Crédito sobre una factura inconsistente.");

        var cnSum = invoice.CreditNotes.Sum(cn => cn.Amount);
        var paidSum = invoice.Payments.Sum(p => p.Amount);
        var balance = Math.Max(0m, invoice.TotalAmount - cnSum - paidSum);

        if (req.Amount > balance)
            return BadRequest($"La Nota de Crédito ({req.Amount}) excede el saldo actual ({balance}).");

        var nextCnNumber = (invoice.CreditNotes.Count == 0)
            ? 1
            : invoice.CreditNotes.Max(x => x.CreditNoteNumber) + 1;

        invoice.CreditNotes.Add(new CreditNote
        {
            CreditNoteNumber = nextCnNumber,
            CreditNoteDate = DateTime.UtcNow,
            Amount = req.Amount
        });

        InvoiceSeeder.RecalculateInvoiceComputedFields(invoice);

        try
        {
            await _db.SaveChangesAsync(ct);
        }
        catch (DbUpdateConcurrencyException)
        {
            return Conflict("La factura fue modificada por otra operación. Recarga el detalle e intenta nuevamente.");
        }

        return Ok(new
        {
            invoice.InvoiceNumber,
            creditNoteNumber = nextCnNumber,
            newInvoiceStatus = invoice.InvoiceStatus.ToString(),
            newPaymentStatus = invoice.PaymentStatus.ToString()
        });
    }

    // GET /api/invoices/reports/overdue-30
    [HttpGet("reports/overdue-30")]
    public async Task<ActionResult<List<OverdueInvoiceDto>>> OverdueMoreThan30Days(
        [FromQuery] bool includeInconsistent = false,
        CancellationToken ct = default)
    {
        var today = DateTime.UtcNow.Date;
        var cutoff = today.AddDays(-30);

        var q = _db.Invoices
            .AsNoTracking()
            .Include(i => i.Customer)
            .Include(i => i.CreditNotes)
            .Include(i => i.Payments)
            .Where(i => i.PaymentStatus == PaymentStatus.Overdue)
            .Where(i => i.PaymentDueDate.Date <= cutoff);

        if (!includeInconsistent)
            q = q.Where(i => !i.IsInconsistent);

        // ✅ Trae a memoria (evita Sum(decimal) en SQL)
        var invoices = await q.ToListAsync(ct);

        var list = invoices.Select(i =>
        {
            var cnSum = i.CreditNotes.Sum(cn => cn.Amount);
            var paidSum = i.Payments.Sum(p => p.Amount);
            var bal = Math.Max(0m, i.TotalAmount - cnSum - paidSum);
            var days = (today - i.PaymentDueDate.Date).Days;

            return new OverdueInvoiceDto(
                i.InvoiceNumber,
                i.Customer.Name,
                bal,
                i.PaymentDueDate,
                days
            );
        }).ToList();

        return Ok(list);
    }

    // GET /api/invoices/reports/summary
    [HttpGet("reports/summary")]
    public async Task<ActionResult<SummaryDto>> Summary(CancellationToken ct = default)
    {
        var total = await _db.Invoices.CountAsync(ct);
        var inconsistent = await _db.Invoices.CountAsync(i => i.IsInconsistent, ct);
        var active = total - inconsistent;

        var byInvoice = await _db.Invoices
            .Where(i => !i.IsInconsistent)
            .GroupBy(i => i.InvoiceStatus)
            .Select(g => new { Key = g.Key.ToString(), Count = g.Count() })
            .ToListAsync(ct);

        var byPayment = await _db.Invoices
            .Where(i => !i.IsInconsistent)
            .GroupBy(i => i.PaymentStatus)
            .Select(g => new { Key = g.Key.ToString(), Count = g.Count() })
            .ToListAsync(ct);

        return Ok(new SummaryDto(
            TotalActive: active,
            TotalInconsistent: inconsistent,
            ByInvoiceStatus: byInvoice.ToDictionary(x => x.Key, x => x.Count),
            ByPaymentStatus: byPayment.ToDictionary(x => x.Key, x => x.Count)
        ));
    }

    // GET /api/invoices/reports/inconsistent
    [HttpGet("reports/inconsistent")]
    public async Task<ActionResult<List<InvoiceListDto>>> Inconsistent(CancellationToken ct = default)
    {
        var invoices = await _db.Invoices
            .AsNoTracking()
            .Include(i => i.Customer)
            .Include(i => i.CreditNotes)
            .Include(i => i.Payments)
            .Where(i => i.IsInconsistent)
            .OrderByDescending(i => i.InvoiceDate)
            .ToListAsync(ct);

        var results = invoices.Select(i =>
        {
            var cnSum = i.CreditNotes.Sum(cn => cn.Amount);
            var paidSum = i.Payments.Sum(p => p.Amount);
            var balance = Math.Max(0m, i.TotalAmount - cnSum - paidSum);

            return new InvoiceListDto(
                i.InvoiceNumber,
                i.InvoiceDate,
                i.Customer.Name,
                i.TotalAmount,
                cnSum,
                paidSum,
                balance,
                i.InvoiceStatus,
                i.PaymentStatus,
                i.PaymentDueDate,
                i.IsInconsistent
            );
        }).ToList();

        return Ok(results);
    }

    // GET /api/invoices/{invoiceNumber}
    [HttpGet("{invoiceNumber:int}")]
    public async Task<ActionResult<InvoiceDetailDto>> GetByNumber(
        [FromRoute] int invoiceNumber,
        CancellationToken ct = default)
    {
        var invoice = await _db.Invoices
            .AsNoTracking()
            .Include(i => i.Customer)
            .Include(i => i.Items)
            .Include(i => i.CreditNotes)
            .Include(i => i.Payments)
            .FirstOrDefaultAsync(i => i.InvoiceNumber == invoiceNumber, ct);

        if (invoice is null) return NotFound("Factura no encontrada.");

        // ✅ Cálculos en memoria (SQLite friendly)
        var cnSum = invoice.CreditNotes.Sum(cn => cn.Amount);
        var paidSum = invoice.Payments.Sum(p => p.Amount);
        var balance = Math.Max(0m, invoice.TotalAmount - cnSum - paidSum);

        var dto = new InvoiceDetailDto(
            invoice.InvoiceNumber,
            invoice.InvoiceDate,
            invoice.InvoiceStatus,
            invoice.PaymentStatus,
            invoice.TotalAmount,
            cnSum,
            paidSum,
            balance,
            invoice.PaymentDueDate,
            invoice.DaysToDue,
            invoice.IsInconsistent,
            invoice.Customer.Run,
            invoice.Customer.Name,
            invoice.Customer.Email,
            invoice.Items
                .OrderBy(x => x.ProductName)
                .Select(x => new InvoiceItemDto(x.ProductName, x.UnitPrice, x.Quantity, x.Subtotal))
                .ToList(),
            invoice.CreditNotes
                .OrderBy(x => x.CreditNoteDate)
                .Select(x => new CreditNoteDto(x.CreditNoteNumber, x.CreditNoteDate, x.Amount))
                .ToList(),
            invoice.Payments
                .OrderBy(x => x.PaidAt)
                .Select(x => new PaymentDto(x.Method, x.PaidAt, x.Amount))
                .ToList()
        );

        return Ok(dto);
    }

    // POST /api/invoices/{invoiceNumber}/payments
    [HttpPost("{invoiceNumber:int}/payments")]
    public async Task<ActionResult> CreatePayment(
    [FromRoute] int invoiceNumber,
    [FromBody] CreatePaymentRequest req,
    CancellationToken ct = default)
    {
        if (req.Amount <= 0)
            return BadRequest("Amount debe ser > 0.");

        // AsSplitQuery solo para evitar el warning de múltiples includes (no es obligatorio)
        var invoice = await _db.Invoices
            .AsSplitQuery()
            .Include(i => i.CreditNotes)
            .Include(i => i.Payments)
            .FirstOrDefaultAsync(i => i.InvoiceNumber == invoiceNumber, ct);

        if (invoice is null) return NotFound("Factura no encontrada.");

        if (invoice.IsInconsistent)
            return BadRequest("No se puede registrar pago sobre una factura inconsistente.");

        if (invoice.InvoiceStatus == InvoiceStatus.Cancelled)
            return BadRequest("La factura está cancelada por Nota de Crédito, no tiene saldo a pagar.");

        var cnSum = invoice.CreditNotes.Sum(cn => cn.Amount);
        var paidSum = invoice.Payments.Sum(p => p.Amount);
        var balance = Math.Max(0m, invoice.TotalAmount - cnSum - paidSum);

        if (req.Amount > balance)
            return BadRequest($"El pago ({req.Amount}) excede el saldo actual ({balance}).");

        // ✅ Insert explícito (evita que EF intente UPDATE por confusión de tracking)
        var payment = new Payment
        {
            Id = Guid.NewGuid(),
            InvoiceId = invoice.Id, // FK apunta al Guid PK de Invoice
            Method = string.IsNullOrWhiteSpace(req.Method) ? null : req.Method.Trim(),
            PaidAt = DateTime.UtcNow,
            Amount = req.Amount
        };

        _db.Payments.Add(payment);

        // ✅ Recalcular SOLO estados (sin tocar payments existentes)
        var effectiveTotal = Math.Max(0m, invoice.TotalAmount - cnSum);
        var newPaidSum = paidSum + req.Amount;

        if (newPaidSum >= effectiveTotal)
        {
            invoice.PaymentStatus = PaymentStatus.Paid;
        }
        else
        {
            var today = DateTime.UtcNow.Date;
            invoice.PaymentStatus = invoice.PaymentDueDate.Date < today
                ? PaymentStatus.Overdue
                : PaymentStatus.Pending;
        }

        await _db.SaveChangesAsync(ct);

        return Ok(new
        {
            invoice.InvoiceNumber,
            paymentId = payment.Id,
            paymentAmount = req.Amount,
            newPaymentStatus = invoice.PaymentStatus.ToString()
        });
    }


}
