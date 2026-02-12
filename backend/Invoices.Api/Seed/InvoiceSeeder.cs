using System.Text.Json;
using Invoices.Api.Data;
using Invoices.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace Invoices.Api.Seed;

public sealed class InvoiceSeeder
{
    private readonly AppDbContext _db;
    private readonly IWebHostEnvironment _env;

    public InvoiceSeeder(AppDbContext db, IWebHostEnvironment env)
    {
        _db = db;
        _env = env;
    }

    public async Task SeedIfEmptyAsync(CancellationToken ct = default)
    {
        if (await _db.Invoices.AnyAsync(ct)) return;

        var jsonPath = Path.Combine(_env.ContentRootPath, "Seed", "bd_exam_invoices.json");
        if (!File.Exists(jsonPath))
            throw new FileNotFoundException($"No se encontró el JSON de seed en: {jsonPath}");

        var json = await File.ReadAllTextAsync(jsonPath, ct);

        var options = new JsonSerializerOptions
        {
            PropertyNameCaseInsensitive = true
        };

        var root = JsonSerializer.Deserialize<SeedInvoicesRootDto>(json, options)
           ?? new SeedInvoicesRootDto();

        var invoicesDto = root.Invoices;


        foreach (var dto in invoicesDto)
        {
            // Customer (upsert por RUN)
            var customer = await _db.Customers
                .FirstOrDefaultAsync(c => c.Run == dto.Customer.CustomerRun, ct);

            if (customer is null)
            {
                customer = new Customer
                {
                    Run = dto.Customer.CustomerRun,
                    Name = dto.Customer.CustomerName,
                    Email = dto.Customer.CustomerEmail
                };
                _db.Customers.Add(customer);
            }
            else
            {
                customer.Name = dto.Customer.CustomerName;
                customer.Email = dto.Customer.CustomerEmail;
            }

            var invoice = new Invoice
            {
                InvoiceNumber = dto.InvoiceNumber,
                InvoiceDate = dto.InvoiceDate,
                TotalAmount = dto.TotalAmount,
                DaysToDue = dto.DaysToDue,
                PaymentDueDate = dto.PaymentDueDate,
                Customer = customer
            };

            foreach (var item in dto.InvoiceDetail)
            {
                invoice.Items.Add(new InvoiceItem
                {
                    ProductName = item.ProductName,
                    UnitPrice = item.UnitPrice,
                    Quantity = item.Quantity,
                    Subtotal = item.Subtotal
                });
            }


            foreach (var cn in dto.InvoiceCreditNote)
            {
                invoice.CreditNotes.Add(new CreditNote
                {
                    CreditNoteNumber = cn.CreditNoteNumber,
                    CreditNoteDate = cn.CreditNoteDate,
                    Amount = cn.CreditNoteAmount
                });
            }

            if (dto.InvoicePayment?.PaymentDate is not null)
            {
                var cnSumSeed = invoice.CreditNotes.Sum(x => x.Amount);
                var effectiveTotal = Math.Max(0m, invoice.TotalAmount - cnSumSeed);

                invoice.Payments.Add(new Payment
                {
                    Id = Guid.NewGuid(),
                    Method = dto.InvoicePayment.PaymentMethod,
                    PaidAt = dto.InvoicePayment.PaymentDate.Value,
                    Amount = effectiveTotal
                });
            }

            RecalculateInvoiceComputedFields(invoice);

            _db.Invoices.Add(invoice);
        }

        await _db.SaveChangesAsync(ct);
    }

    public static void RecalculateInvoiceComputedFields(Invoice invoice)
    {
        var itemsSum = invoice.Items.Sum(x => x.Subtotal);
        invoice.IsInconsistent = itemsSum != invoice.TotalAmount;

        var cnSum = invoice.CreditNotes.Sum(x => x.Amount);
        if (cnSum <= 0) invoice.InvoiceStatus = InvoiceStatus.Issued;
        else if (cnSum < invoice.TotalAmount) invoice.InvoiceStatus = InvoiceStatus.Partial;
        else invoice.InvoiceStatus = InvoiceStatus.Cancelled;

        var paidSum = invoice.Payments.Sum(p => p.Amount);
        var effectiveTotal = Math.Max(0m, invoice.TotalAmount - cnSum);

        if (paidSum >= effectiveTotal)
        {
            invoice.PaymentStatus = PaymentStatus.Paid;
        }
        else
        {
            var today = DateTime.UtcNow.Date;
            invoice.PaymentStatus = (invoice.PaymentDueDate.Date < today)
                ? PaymentStatus.Overdue
                : PaymentStatus.Pending;
        }
    }

}
