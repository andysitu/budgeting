using Budgeting.Models.Transactions;
using System.ComponentModel.DataAnnotations.Schema;
using Microsoft.EntityFrameworkCore.Metadata.Internal;
using Microsoft.EntityFrameworkCore;

namespace Budgeting.Models.Accounts;

public class HoldingTransaction : BaseEntity
{
    public decimal Shares { get; set; } = 0;
    public decimal Price { get; set; } = 1;
    public long HoldingId { get; set; }
    [Comment("Whether the payment has been paid or received.")]
    public bool Settled { get; set; } = true;

    [ForeignKey(nameof(HoldingId))]
    public virtual Holding Holding { get; set; } = null!;
    // Only source or destination is ever filled. Not both.
    public virtual Transaction? SourceTransaction { get; set; }
    public virtual Transaction? DestinationTransaction { get; set; }
}