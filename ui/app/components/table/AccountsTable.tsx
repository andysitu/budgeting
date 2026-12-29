import Chip from '../Chip';
import { HoldingType } from '@/network/holdingType';
import {
  Account,
  deleteHolding,
  fetchAccounts,
  Holding,
  transferHolding,
} from '@/network/account';
import { forwardRef, useImperativeHandle, useRef, useState } from 'react';
import Table, { Columns } from './Table';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faArrowRight,
  faCrop,
  faFileInvoiceDollar,
  faPlus,
  faRightLeft,
} from '@fortawesome/free-solid-svg-icons';
import AddHoldingDialog from '../dialog/AddHoldingDialog';
import { faTrashCan } from '@fortawesome/free-regular-svg-icons';
import ConfirmOrCancel from '../icons/ConfirmOrCancel';
import { useDispatch } from 'react-redux';
import { addMessage } from '@/lib/features/snackbar/snackbarSlice';
import { roundToDecimal, stringSorter, useMount } from '@/lib/common/util';
import AddAccountDialog from '../dialog/AddAccountDialog';
import TransactionView from './component/TransactionView';
import AddToHoldingDialog from '../dialog/AddToHoldingDialog';
import EditHoldingDialog from '../dialog/EditHoldingDialog';

export type AccountTableHandle = {};

interface AccountTableProps {
  types: HoldingType[];
  onUpdate?: () => void;
}

const AccountsTable = forwardRef(function AccountsTable(
  { onUpdate, types }: AccountTableProps,
  ref,
) {
  const dispatch = useDispatch();

  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [accountForAddHolding, setAccountForAddHolding] = useState<
    undefined | Account | null
  >(null);
  const [selectHoldingIdForDelete, setSelectHoldingIdForDelete] = useState<
    null | number
  >(null);

  const [toggledTransfer, setToggledTransfer] = useState<boolean>(false);
  const [selectedIdFromTransfer, setSelectedIdFromTransfer] = useState<
    number | null
  >(null);
  const [selectedIdToTransfer, setSelectedIdToTransfer] = useState<
    number | null
  >(null);
  const [sharesToTransferFrom, setSharesToTransferFrom] = useState<'' | number>(
    '',
  );
  const [sharesToTransferTo, setSharesToTransferTo] = useState<'' | number>('');

  const [selectedHoldingForAdding, setSelectedHoldingForAdding] = useState<
    undefined | Holding
  >(undefined);

  const [selectedHoldingForEditing, setSelectedHoldingForEditing] = useState<
    undefined | Holding
  >(undefined);

  const [holdingForViewTransactions, setHoldingForViewTransactions] =
    useState<Holding | null>(null);

  const [loading, setLoading] = useState(false);

  const fromTransferInputRef = useRef<HTMLInputElement>(null);

  const getAccounts = async () => {
    try {
      const accounts = await fetchAccounts();
      accounts.sort((a, b) => {
        return stringSorter(a.name, b.name);
      });
      // Update selected view holding
      if (holdingForViewTransactions) {
        const id = holdingForViewTransactions.id;
        let newSelectedHolding = null;
        for (const account of accounts) {
          const newHoldings = account?.holdings ?? [];

          for (const newHolding of newHoldings) {
            if (newHolding.id === id) {
              newSelectedHolding = newHolding;
              break;
            }
          }
          if (newSelectedHolding) break;
        }
        setHoldingForViewTransactions(newSelectedHolding);
      }
      setAccounts(accounts);
    } catch (error) {
      // Might not be logged in
      setAccounts([]);
    }
  };

  useMount(() => {
    getAccounts();
  });

  useImperativeHandle(ref, () => {
    return {};
  });

  const toggleTransferHoldings = () => {
    // check if there are enough accounts / holdings first

    if (!(accounts.length > 0)) {
      return dispatch(
        addMessage('There are no accounts created. Please create an account.'),
      );
    }

    let totalHoldings = 0;
    for (const account of accounts) {
      const holdings = account.holdings;
      const numHoldings = holdings?.length ?? 0;
      totalHoldings += numHoldings;
      if (totalHoldings >= 2) break;
    }
    if (!(totalHoldings >= 2)) {
      return dispatch(
        addMessage(
          'There must be at least 2 holdings total in all the accounts.',
        ),
      );
    }
    setToggledTransfer(true);
  };

  const findAccountIdByHolding = (holdingId: number): number | undefined => {
    for (const account of accounts) {
      const holdings = account.holdings;
      for (const h of holdings) {
        if (h.id == holdingId) {
          return account.id;
        }
      }
    }
  };
  const findHoldingById = (holdingId: number): Holding | undefined => {
    for (const account of accounts) {
      const holdings = account.holdings;
      for (const h of holdings) {
        if (h.id == holdingId) {
          return h;
        }
      }
    }
  };

  const confirmDeleteHolding = async (holdingId: number) => {
    // find account of the holding
    const accountId = findAccountIdByHolding(holdingId);
    if (accountId != null) {
      await deleteHolding(accountId, holdingId);
      await getAccounts();
      if (onUpdate) onUpdate();
    }
  };

  const getHoldingColumns = (): Columns<Holding>[] => {
    const columns: Columns<Holding>[] = [
      {
        field: 'name',
        header: 'Name',
        cellStyle: { width: '200px' },
      },
      {
        field: '',
        header: 'Types',
        render: (holding: Holding) =>
          holding.types.length ? (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {holding.types
                .map(
                  (type) =>
                    types.find((current) => current.id === type.id) ?? type,
                )
                .map((type) => (
                  <Chip
                    key={type.id}
                    label={type.name}
                    title={type.description}
                  />
                ))}
            </div>
          ) : (
            ''
          ),
        cellStyle: {
          width: '140px',
        },
      },
      {
        field: 'price',
        header: 'Price',
        cellStyle: { width: '80px' },
        render: (holding: Holding) => {
          if (holding.isMonetary) {
            return '-';
          } else {
            return String(roundToDecimal(holding.price));
          }
        },
      },
      {
        field: 'shares',
        header: 'Shares',
        cellStyle: { width: '80px' },
        render: (holding: Holding) => String(roundToDecimal(holding.shares)),
      },
      {
        field: '',
        header: 'Total',
        render: (holding: Holding) => String(holding.price * holding.shares),
        cellStyle: { width: '80px' },
      },
      {
        field: '',
        header: '',
        cellStyle: { width: '130px' },
        render: (holding: Holding) => {
          if (toggledTransfer) return '';
          const id = holding.id;
          if (selectHoldingIdForDelete == id) {
            return (
              <div>
                <ConfirmOrCancel
                  onConfirm={() => {
                    confirmDeleteHolding(id);
                  }}
                  onCancel={() => {
                    setSelectHoldingIdForDelete(null);
                  }}
                />
              </div>
            );
          }
          return (
            <div>
              <button
                className="icon"
                onClick={() => {
                  setSelectedHoldingForAdding(holding);
                }}
              >
                <FontAwesomeIcon color="green" icon={faPlus} />
              </button>
              <button
                className="icon"
                onClick={() => {
                  setSelectedHoldingForEditing(holding);
                }}
              >
                <FontAwesomeIcon color="grey" icon={faCrop} />
              </button>
              <button
                className="icon"
                onClick={() => {
                  if (holding.id == holdingForViewTransactions?.id) {
                    setHoldingForViewTransactions(null);
                  } else {
                    setHoldingForViewTransactions(holding);
                  }
                }}
              >
                <FontAwesomeIcon icon={faFileInvoiceDollar} />
              </button>
              <button
                className="icon"
                onClick={() => {
                  setSelectHoldingIdForDelete(id);
                }}
              >
                <FontAwesomeIcon color="red" icon={faTrashCan} />
              </button>
            </div>
          );
        },
      },
    ];

    if (toggledTransfer) {
      columns.unshift(
        {
          field: '',
          header: 'From',
          render: (holding: Holding) => {
            const id = holding.id;
            return (
              <input
                type="checkbox"
                disabled={id === selectedIdToTransfer}
                checked={id === selectedIdFromTransfer}
                onChange={() => {
                  if (id === selectedIdFromTransfer) {
                    setSelectedIdFromTransfer(null);
                  } else {
                    setSelectedIdFromTransfer(id);

                    if (selectedIdToTransfer != null) {
                      setTimeout(() => {
                        if (fromTransferInputRef.current)
                          fromTransferInputRef.current.focus();
                      }, 100);
                    }
                  }
                }}
              />
            );
          },
          cellStyle: { width: '50px' },
        },
        {
          field: '',
          header: 'To',
          render: (holding: Holding) => {
            const id = holding.id;
            return (
              <input
                type="checkbox"
                disabled={id === selectedIdFromTransfer}
                checked={id === selectedIdToTransfer}
                onChange={() => {
                  if (id === selectedIdToTransfer) {
                    setSelectedIdToTransfer(null);
                  } else {
                    setSelectedIdToTransfer(id);
                    if (selectedIdFromTransfer != null) {
                      setTimeout(() => {
                        if (fromTransferInputRef.current)
                          fromTransferInputRef.current.focus();
                      }, 100);
                    }
                  }
                }}
              />
            );
          },
          cellStyle: { width: '50px' },
        },
      );
    }

    return columns;
  };

  const clearTransferringInput = () => {
    setSelectedIdFromTransfer(null);
    setSelectedIdToTransfer(null);
    setSharesToTransferFrom('');
    setSharesToTransferTo('');
  };

  const confirmTransferShares = async () => {
    if (selectedIdFromTransfer == null || selectedIdToTransfer == null) {
      return dispatch(addMessage('To and From accounts must be selected.'));
    } else if (sharesToTransferFrom == 0 || sharesToTransferTo == 0) {
      return dispatch(addMessage('Shares cannot be 0'));
    } else if (sharesToTransferFrom == '' || sharesToTransferTo == '') {
      return dispatch(addMessage('Shares to transfer must not be empty'));
    }
    const fromHolding = findHoldingById(selectedIdFromTransfer);
    const sharesFromHolding = fromHolding?.shares ?? 0;

    if (!(sharesToTransferFrom > 0) || !(sharesToTransferTo > 0)) {
      return dispatch(addMessage('Shares to transfer must be greater than 0'));
    } else if (sharesFromHolding < sharesToTransferFrom) {
      return dispatch(
        addMessage(
          `There are not enough shares in the holding ${fromHolding?.name}`,
        ),
      );
    }

    setLoading(true);
    try {
      await transferHolding(
        selectedIdFromTransfer,
        selectedIdToTransfer,
        sharesToTransferFrom,
        sharesToTransferTo,
      );
      clearTransferringInput();
      await getAccounts();
    } catch {
      dispatch(addMessage('An error occurred transferring the holdings'));
    } finally {
      setLoading(false);
    }
  };

  const renderTopButtons = () => {
    if (toggledTransfer) {
      const transferFromId = 'transfer-input-from';
      const transferToId = 'transfer-input-to';

      const toAndFromSelected =
        selectedIdFromTransfer != null && selectedIdToTransfer != null;
      let placeholder = '';
      if (toAndFromSelected) {
        const fromHolding = findHoldingById(selectedIdFromTransfer);
        if (fromHolding) {
          placeholder = `Max ${fromHolding.shares} Shares`;
        }
      }

      const disabled = !toAndFromSelected;

      return (
        <div>
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              alignItems: 'center',
            }}
          >
            <div style={{ marginBottom: '4px' }}>Transfer Shares</div>
            <div style={{ display: 'flex', alignItems: 'center' }}>
              <div>
                <input
                  id={transferFromId}
                  type="number"
                  disabled={disabled}
                  placeholder={placeholder}
                  value={sharesToTransferFrom}
                  ref={fromTransferInputRef}
                  onChange={(e) => {
                    const value = e.target.value;
                    if (value == '') {
                      setSharesToTransferFrom(value);
                    } else {
                      setSharesToTransferFrom(Number(e.target.value));
                    }
                  }}
                  style={{ width: '120px' }}
                />
              </div>
              <div style={{ padding: '0px 4px' }}>
                <FontAwesomeIcon icon={faArrowRight} />
              </div>
              <div>
                <input
                  id={transferToId}
                  type="number"
                  disabled={!toAndFromSelected}
                  value={sharesToTransferTo}
                  placeholder="Shares To"
                  onChange={(e) => {
                    const value = e.target.value;
                    if (value == '') {
                      setSharesToTransferTo(value);
                    } else {
                      setSharesToTransferTo(Number(e.target.value));
                    }
                  }}
                  style={{ width: '120px' }}
                />
              </div>
            </div>{' '}
            <div>
              <ConfirmOrCancel
                onConfirm={() => {
                  confirmTransferShares();
                }}
                onCancel={() => {
                  setToggledTransfer(false);
                }}
                disabled={disabled}
              />
            </div>
          </div>
        </div>
      );
    }
    return (
      <div>
        <button
          className="icon"
          onClick={() => {
            toggleTransferHoldings();
          }}
        >
          <FontAwesomeIcon icon={faRightLeft} />
        </button>
      </div>
    );
  };

  const renderAccountsLists = () => {
    const accountList = [];
    for (const account of accounts) {
      const { id, name } = account;
      const holdings = [...account.holdings];

      let total = 0;
      for (const holding of holdings) {
        total += holding.shares * holding.price;
      }

      holdings.sort((a, b) => stringSorter(a.name, b.name));

      accountList.push(
        <div
          key={`account-row-${id}`}
          style={{ width: '760px', marginBottom: '14px' }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <div style={{ fontWeight: 'bold' }}>{name}</div>
            <div>
              <button
                className="icon"
                onClick={() => {
                  const account = accounts.find((a) => a.id == Number(id));
                  setAccountForAddHolding(account);
                }}
              >
                <FontAwesomeIcon color="green" icon={faPlus} />
              </button>
            </div>
          </div>
          <div
            style={{
              borderTop: '1px solid lightgray',
              borderBottom: '1px solid lightgray',
              paddingTop: '6px',
              paddingBottom: '6px',
            }}
          >
            <Table columns={getHoldingColumns()} dataList={holdings} />
          </div>
          <div style={{ margin: '4px 0px' }}>{`Total: ${total}`}</div>
        </div>,
      );
    }

    return (
      <>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            marginBottom: '18px',
          }}
        >
          <div style={{ fontWeight: 'bold' }}>Accounts</div>
          <button
            className="icon"
            onClick={() => {
              setAddDialogOpen(true);
            }}
          >
            <FontAwesomeIcon color="green" icon={faPlus} />
          </button>
        </div>
        {accountList.length === 0 && <p>No accounts yet.</p>}
        {accountList}
      </>
    );
  };

  return (
    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
      <div>
        {renderTopButtons()}
        {renderAccountsLists()}
        <AddHoldingDialog
          types={types}
          open={accountForAddHolding != null}
          account={accountForAddHolding}
          onClose={() => {
            setAccountForAddHolding(null);
          }}
          onCreate={async () => {
            await getAccounts();
            if (onUpdate) onUpdate();
            setAccountForAddHolding(null);
          }}
        />
        <AddToHoldingDialog
          open={selectedHoldingForAdding != null}
          onClose={() => setSelectedHoldingForAdding(undefined)}
          holding={selectedHoldingForAdding}
          onAdd={async (data) => {
            await getAccounts();
            if (onUpdate) onUpdate();
          }}
        />
        <AddAccountDialog
          open={addDialogOpen}
          onClose={() => {
            setAddDialogOpen(false);
          }}
          onCreate={async () => {
            try {
              await getAccounts();
              setAddDialogOpen(false);
            } catch {
              dispatch(addMessage('Error adding an account.'));
            }
          }}
        />
        <EditHoldingDialog
          types={types}
          open={selectedHoldingForEditing != null}
          onClose={() => {
            setSelectedHoldingForEditing(undefined);
          }}
          holding={selectedHoldingForEditing}
          onUpdate={async (_data) => {
            await getAccounts();
            if (onUpdate) onUpdate();
            setSelectedHoldingForEditing(undefined);
            dispatch(addMessage('The holding was updated'));
          }}
        />
      </div>
      <div style={{ width: '100%', margin: '5px' }}>
        <TransactionView
          holding={holdingForViewTransactions}
          onClose={() => {
            setHoldingForViewTransactions(null);
          }}
          onUpdate={() => {
            getAccounts();
          }}
        />
      </div>
    </div>
  );
});

export default AccountsTable;
