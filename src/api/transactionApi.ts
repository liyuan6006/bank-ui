import axios from "axios";

import type {
  Transaction
}
from "../models/Transaction";

export type TransactionSearchRequest = {
  term?: string;
  customerId?: string;
  accountId?: string;
  merchant?: string;
  merchantCategory?: string;
  city?: string;
  state?: string;
  channel?: string;
  note?: string;
  dateFrom?: string;
  dateTo?: string;
  minAmount?: number;
  maxAmount?: number;
  isInternational?: boolean;
  pageNumber?: number;
  pageSize?: number;
};

const api = axios.create({
  baseURL:
    "https://localhost:7170/api/transactions"
});

export const getAll = () =>
  api.get<Transaction[]>("/getall");

export const getPagedTraditional = (
  pageNumber: number,
  pageSize: number
) =>
  api.get<Transaction[]>("/GetPaged_Traditional", {
    params: {
      pageNumber,
      pageSize,
    },
  });

export const searchTransactions = (
  request: TransactionSearchRequest
) =>
  api.post<Transaction[]>("/search", request);

export const autocomplete = (
  term: string
) =>
  api.get<unknown[]>("/autocomplete", {
    params: {
      term,
    },
  });

export const search = (
  term: string
) =>
  api.get(
    `/search?term=${encodeURIComponent(
      term
    )}`
  );

export const searchFuzzy = (
  term: string
) =>
  api.get(
    `/searchfuzzy?term=${encodeURIComponent(
      term
    )}`
  );

export const searchRegex = (
  term: string
) =>
  api.get(
    `/search-regex?term=${encodeURIComponent(
      term
    )}`
  );

export const create = (
  transaction: Transaction
) =>
  api.post(
    "/create",
    transaction
  );

export const update = (
  transaction: Transaction
) =>
  api.put(
    "/update",
    transaction
  );

export const remove = (
  id: string
) =>
  api.delete(
    `/delete/${id}`
  );
