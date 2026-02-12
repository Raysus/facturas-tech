using Invoices.Api.Models;

namespace Invoices.Api.Dtos;

public sealed record CreatePaymentRequest(decimal Amount, string? Method);
