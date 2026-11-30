import { sendRequest } from './util';
import { HoldingHistory } from './account';

export interface AddToHolding {
  id: number;
  name?: string;
  description?: string;
  amount?: number;
  shares?: number;
  modifyHolding?: boolean;
  date: Date | string;
}

export interface EditHoldingData {
  typeIds?: number[];
  name?: string;
  price?: number;
  shares?: number;
  historicalDate?: Date | string | null;
}

const addToHolding = async (addToHoldingData: AddToHolding) => {
  if (
    (addToHoldingData.amount == null || !(addToHoldingData.amount > 0)) &&
    (addToHoldingData.shares == null || !(addToHoldingData.shares > 0))
  ) {
    throw new Error('Invalid amounts provided to addToHolding');
  } else if (!(addToHoldingData.id > 0)) {
    throw new Error('Invalid id provided to addToHolding');
  }

  return sendRequest(`api/holdings/${addToHoldingData.id}/add`, 'POST', {
    body: JSON.stringify(addToHoldingData),
  });
};

const editHolding = async (id: number, editHoldingData: EditHoldingData) => {
  return sendRequest(`api/holdings/${id}`, 'PATCH', {
    body: JSON.stringify(editHoldingData),
  });
};

const fetchHoldingLogs = async (): Promise<HoldingHistory[]> => {
  return sendRequest('api/holdings/logs', 'GET');
};

export { addToHolding, editHolding, fetchHoldingLogs };
