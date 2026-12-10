import { useState } from 'react';
import { fetchHoldingLogs } from '@/network/holding';
import { HoldingHistory } from '@/network/account';
import { useMount } from '@/lib/common/util';
import Table from '../table/Table';

function Logs() {
  const [logs, setLogs] = useState<HoldingHistory[]>([]);

  const loadLogs = async () => {
    const logs = await fetchHoldingLogs();
    setLogs(logs);
  };

  useMount(() => {
    loadLogs();
  });

  return (
    <Table
      columns={[
        {
          field: 'holding_name',
          header: 'Name',
          cellStyle: { width: '140px' },
        },
        {
          field: 'date',
          header: 'Date',
          render: ({ date }) => new Date(date).toLocaleDateString(),
          cellStyle: { width: '120px' },
        },
        {
          field: 'date',
          header: 'Time',
          render: ({ date }) => new Date(date).toLocaleTimeString(),
          cellStyle: { width: '120px' },
        },
        {
          field: 'shares',
          header: 'Shares',
          render: ({ old_shares, new_shares }) => {
            if (old_shares != new_shares)
              return `${old_shares} → ${new_shares}`;
            else return String(old_shares);
          },
          cellStyle: { width: '100px' },
        },
        {
          field: 'price',
          header: 'Price',
          render: ({ old_price, new_price }) => {
            if (old_price !== new_price) return `${old_price} → ${new_price}`;
            else return String(old_price);
          },
          cellStyle: { width: '100px' },
        },
      ]}
      dataList={logs}
    />
  );
}

export default Logs;
