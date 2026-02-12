using System.ComponentModel.DataAnnotations;

namespace Invoices.Api.Models;

public class Customer
{
    public Guid Id { get; set; } = Guid.NewGuid();

    [MaxLength(64)]
    public string Run { get; set; } = default!;

    [MaxLength(255)]
    public string Name { get; set; } = default!;

    [MaxLength(255)]
    public string Email { get; set; } = default!;

    public List<Invoice> Invoices { get; set; } = new();
}
