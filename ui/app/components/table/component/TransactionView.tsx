import {
  fetchHoldingHistory,
  fetchTransactions,
  Holding,
  HoldingHistory,
  Transaction,
} from '@/network/account';
import {
  setTransactionActive,
  setTransactionInactive,
} from '@/network/transaction';
import { faCircle } from '@fortawesome/free-regular-svg-icons';
import {
  faArrowRight,
  faCircleCheck,
  faClose,
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useEffect, useState } from 'react';
import Tabs from '../../tabs';
import { roundToDecimal } from '@/lib/common/util';

interface TransactionViewProps {
  holding: Holding | null;
  onClose: () => void;
  onUpdate: () => void;
}

const formatChangeText = (
  oldValue: number,
  newValue: number,
  useDollar: boolean = false,
) =>
  oldValue == newValue
    ? `${useDollar ? '$' : ''}${newValue}`
    : `${useDollar ? '$' : ''}${oldValue} → ${useDollar ? '$' : ''}${newValue}`;

function TransactionView({ holding, onClose, onUpdate }: TransactionViewProps) {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [holdingHistory, setHoldingHistory] = useState<HoldingHistory[]>([]);
  const [loading, setLoading] = useState(false);

  const rightLeftPadding = '14px';

  const getHoldingActivity = async (holdingId: number) => {
    setLoading(true);
    try {
      const [transactions, history] = await Promise.all([
        fetchTransactions(holdingId),
        fetchHoldingHistory(holdingId),
      ]);
      setTransactions(transactions);
      setHoldingHistory(history);
    } catch (error) {
      console.error(`Error encountered: ${error}`);
      setTransactions([]);
      setHoldingHistory([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!holding) return;
    const holdingId = holding.id;

    getHoldingActivity(holdingId);
  }, [holding]);

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center' }}>
        Loading...
      </div>
    );
  } else if (holding == null) return '';

  const showTransactions = (active: boolean) => {
    if (active && transactions.length == 0) {
      return <div>There are no Transactions</div>;
    }

    const filteredTransactions = transactions.filter((t) => t.active == active);

    if (!active && filteredTransactions.length == 0) {
      return null;
    }

    const transactionElements = [];
    for (const t of filteredTransactions) {
      const {
        id,
        name,
        description,
        from_holding_transaction,
        to_holding_transaction,
        date,
      } = t;

      const d = new Date(date);

      const transactionRow = [];

      if (from_holding_transaction) {
        const { shares, price, holding } = from_holding_transaction;
        const { name, id: holdingId } = holding;
        transactionRow.push(
          <div key={`from_holding_${id}_${holdingId}`} style={{ flex: 1 }}>
            <div>{`${holding.name ? holding.name : '-'}`}</div>
            <div>{`Shares: ${roundToDecimal(shares)} | Price: ${roundToDecimal(price)} | Total: ${roundToDecimal(shares * price)}`}</div>
          </div>,
        );
      } else {
        transactionRow.push(
          <div key={`from_holding_${id}_none`} style={{ flex: 1 }}>
            -
          </div>,
        );
      }

      transactionRow.push(
        <div key={`transaction_arrow_${id}`} style={{ paddingInline: 20 }}>
          <FontAwesomeIcon icon={faArrowRight} />
        </div>,
      );

      if (to_holding_transaction) {
        const { shares, price, holding } = to_holding_transaction;
        const { name, id: holdingId } = holding;
        transactionRow.push(
          <div key={`to_holding_${id}_${holdingId}`} style={{ flex: 1 }}>
            <div>{`${holding.name ? holding.name : '-'}`}</div>
            <div>{`Shares: ${roundToDecimal(shares)} | Price: ${roundToDecimal(price)} | Total: ${roundToDecimal(shares * price)}`}</div>
          </div>,
        );
      } else {
        transactionRow.push(
          <div key={`to_holding_${id}_none`} style={{ flex: 1 }}>
            -
          </div>,
        );
      }

      const transactionBody = (
        <div key={`transaction-list-${id}`}>
          <div>{`${d.toLocaleString()}`}</div>
          <div
            style={{
              paddingBottom: '8px',
              marginBottom: '8px',
              borderBottom: '1px solid lightgray',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            {transactionRow}
            {
              <button
                className="icon"
                onClick={async () => {
                  if (active) {
                    await setTransactionInactive(id);
                  } else {
                    await setTransactionActive(id);
                  }
                  onUpdate();
                }}
              >
                {active ? (
                  <FontAwesomeIcon icon={faCircleCheck} />
                ) : (
                  <FontAwesomeIcon icon={faCircle} />
                )}
              </button>
            }
          </div>
        </div>
      );

      transactionElements.push(transactionBody);
    }

    return (
      <div style={{ marginRight: rightLeftPadding }}>{transactionElements}</div>
    );
  };

  const inactiveRows = showTransactions(false);

  const historyRows = holdingHistory.map((history) => {
    const oldTotal = roundToDecimal(history.old_shares * history.old_price);
    const newTotal = roundToDecimal(history.new_shares * history.new_price);

    return (
      <div
        key={`holding-history-${history.id}`}
        style={{
          paddingBottom: '8px',
          marginBottom: '8px',
          borderBottom: '1px solid lightgray',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <div>
          <div>
            {`${formatChangeText(history.old_shares, history.new_shares)} ${
              history.old_shares === 1 && history.new_shares === 1
                ? 'share'
                : 'shares'
            } @ ${formatChangeText(history.old_price, history.new_price, true)}`}
          </div>
          <div style={{ color: 'dimgray', fontSize: '0.85em' }}>
            {new Date(history.date).toLocaleString([], {
              dateStyle: 'short',
              timeStyle: 'short',
            })}
            {history.is_historical ? ' · Historical entry' : ''}
          </div>
        </div>
        <div style={{ fontWeight: 'bold', whiteSpace: 'nowrap' }}>
          {formatChangeText(oldTotal, newTotal)}
        </div>
      </div>
    );
  });

  return (
    <div
      style={{
        overflow: 'auto',
        border: '1px solid black',
        borderRadius: '5px',
        padding: '5px',
        paddingLeft: rightLeftPadding,
        height: '100%',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div style={{ fontWeight: 'bold' }}>{`Transactions${
          holding != null ? ` for ${holding.name ? holding.name : '-'}` : ''
        }`}</div>
        <button
          className={'icon'}
          onClick={() => {
            onClose();
          }}
        >
          <FontAwesomeIcon icon={faClose} />
        </button>
      </div>

      <Tabs
        elements={{
          Transactions: (
            <div>
              {showTransactions(true)}

              {inactiveRows && (
                <div style={{ paddingTop: '10px', paddingBottom: '10px' }}>
                  <div style={{ fontWeight: 'bold' }}>
                    Inactive Transactions
                  </div>
                  {inactiveRows}
                </div>
              )}
            </div>
          ),
          'Historical Data': (
            <div style={{ paddingTop: '10px', marginRight: rightLeftPadding }}>
              <div style={{ fontWeight: 'bold', paddingBottom: '8px' }}>
                Historical Data
              </div>
              {historyRows.length > 0 ? (
                historyRows
              ) : (
                <div>There is no historical data</div>
              )}
            </div>
          ),
        }}
      />
    </div>
  );
}

export default TransactionView;
