using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace api.Migrations
{
    /// <inheritdoc />
    public partial class MoveSettledToHoldingTransaction : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "Settled",
                table: "Transactions");

            migrationBuilder.AddColumn<bool>(
                name: "Settled",
                table: "HoldingTransactions",
                type: "boolean",
                nullable: false,
                defaultValue: false,
                comment: "Whether the payment has been paid or received.");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "Settled",
                table: "HoldingTransactions");

            migrationBuilder.AddColumn<bool>(
                name: "Settled",
                table: "Transactions",
                type: "boolean",
                nullable: false,
                defaultValue: true,
                comment: "Whether the payment has been paid or received.");
        }
    }
}
