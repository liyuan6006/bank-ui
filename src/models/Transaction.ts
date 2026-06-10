export interface Transaction {
  id?: string;
  transactionId: string;
  customerId: string;
  accountId: string;
  amount: number;
  merchant: string;
  merchantCategory: string;
  city: string;
  state: string;
  timestamp: string;
  channel: string;
  isInternational: boolean;
  note: string;
}