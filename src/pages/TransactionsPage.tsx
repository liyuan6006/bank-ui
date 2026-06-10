import { useEffect, useState } from "react";

import * as api from "../api/transactionApi";
import type { TransactionSearchRequest } from "../api/transactionApi";
import type { Transaction } from "../models/Transaction";
import TransactionTable from "../components/TransactionTable";

type SearchFilters = {
  term: string;
  customerId: string;
  accountId: string;
  merchant: string;
  merchantCategory: string;
  city: string;
  state: string;
  channel: string;
  note: string;
  dateFrom: string;
  dateTo: string;
  minAmount: string;
  maxAmount: string;
  isInternational: string;
};

type Props = {
  onCreateNew: () => void;
};

type AutocompleteOption = {
  label: string;
  values: Partial<Pick<SearchFilters, "customerId" | "merchant" | "merchantCategory" | "note">>;
};

const emptyFilters = (): SearchFilters => ({
  term: "",
  customerId: "",
  accountId: "",
  merchant: "",
  merchantCategory: "",
  city: "",
  state: "",
  channel: "",
  note: "",
  dateFrom: "",
  dateTo: "",
  minAmount: "",
  maxAmount: "",
  isInternational: "",
});

const hasSearchCriteria = (filters: SearchFilters): boolean =>
  Object.values(filters).some((value) => value.trim().length > 0);

const normalizeAutocompleteField = (field: string): keyof AutocompleteOption["values"] | null => {
  const normalized = field.toLowerCase();

  if (normalized === "customerid" || normalized === "customer") {
    return "customerId";
  }

  if (normalized === "merchant") {
    return "merchant";
  }

  if (
    normalized === "merchantcategory" ||
    normalized === "category"
  ) {
    return "merchantCategory";
  }

  if (normalized === "note") {
    return "note";
  }

  return null;
};

const getStringValue = (
  record: Record<string, unknown>,
  keys: string[]
): string => {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === "string" && value.trim().length > 0) {
      return value;
    }
  }

  return "";
};

const toAutocompleteOption = (item: unknown): AutocompleteOption => {
  if (typeof item === "string") {
    return {
      label: item,
      values: {},
    };
  }

  if (item && typeof item === "object") {
    const record = item as Record<string, unknown>;
    const label = getStringValue(record, [
      "label",
      "value",
      "text",
      "term",
      "name",
      "Label",
      "Value",
      "Text",
      "Term",
      "Name",
    ]);
    const values: AutocompleteOption["values"] = {};

    const directFields: Array<keyof AutocompleteOption["values"]> = [
      "customerId",
      "merchant",
      "merchantCategory",
      "note",
    ];

    directFields.forEach((field) => {
      const value = getStringValue(record, [
        field,
        field.charAt(0).toUpperCase() + field.slice(1),
      ]);

      if (value) {
        values[field] = value;
      }
    });

    const rawField = getStringValue(record, [
      "field",
      "type",
      "property",
      "fieldName",
      "Field",
      "Type",
      "Property",
      "FieldName",
    ]);
    const rawValue = getStringValue(record, [
      "value",
      "text",
      "term",
      "Value",
      "Text",
      "Term",
    ]);
    const normalizedField = normalizeAutocompleteField(rawField);

    if (normalizedField && rawValue) {
      values[normalizedField] = rawValue;
    }

    return {
      label: label || rawValue || JSON.stringify(item),
      values,
    };
  }

  return {
    label: String(item),
    values: {},
  };
};

const toSearchRequest = (
  filters: SearchFilters,
  pageNumber: number,
  pageSize: number
): TransactionSearchRequest => {
  const request: TransactionSearchRequest = {
    pageNumber,
    pageSize,
  };

  if (filters.term.trim()) request.term = filters.term.trim();
  if (filters.customerId.trim()) request.customerId = filters.customerId.trim();
  if (filters.accountId.trim()) request.accountId = filters.accountId.trim();
  if (filters.merchant.trim()) request.merchant = filters.merchant.trim();
  if (filters.merchantCategory.trim()) {
    request.merchantCategory = filters.merchantCategory.trim();
  }
  if (filters.city.trim()) request.city = filters.city.trim();
  if (filters.state.trim()) request.state = filters.state.trim();
  if (filters.channel.trim()) request.channel = filters.channel.trim();
  if (filters.note.trim()) request.note = filters.note.trim();
  if (filters.dateFrom.trim()) request.dateFrom = filters.dateFrom;
  if (filters.dateTo.trim()) request.dateTo = filters.dateTo;
  if (filters.minAmount.trim()) request.minAmount = Number(filters.minAmount);
  if (filters.maxAmount.trim()) request.maxAmount = Number(filters.maxAmount);
  if (filters.isInternational.trim()) {
    request.isInternational = filters.isInternational === "true";
  }

  return request;
};

function TransactionsPage({ onCreateNew }: Props) {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [paginationEnabled, setPaginationEnabled] = useState<boolean>(false);
  const [pageNumber, setPageNumber] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(20);
  const [lastPageCount, setLastPageCount] = useState<number>(0);
  const [filters, setFilters] = useState<SearchFilters>(emptyFilters());
  const [searchApplied, setSearchApplied] = useState<boolean>(false);
  const [autocompleteItems, setAutocompleteItems] = useState<
    AutocompleteOption[]
  >([]);
  const [autocompleteLoading, setAutocompleteLoading] =
    useState<boolean>(false);
  const [autocompleteOpen, setAutocompleteOpen] = useState<boolean>(false);
  const [selectedAutocomplete, setSelectedAutocomplete] =
    useState<AutocompleteOption | null>(null);
  const [lockedFields, setLockedFields] = useState<
    Partial<Record<keyof SearchFilters, boolean>>
  >({});

  const updateFilter = (
    key: keyof SearchFilters,
    value: string
  ): void => {
    setFilters((current) => ({
      ...current,
      [key]: key === "state" ? value.toUpperCase() : value,
    }));
  };

  const changeSearchTerm = (value: string): void => {
    setSelectedAutocomplete(null);
    setLockedFields({});
    setFilters((current) => ({
      ...current,
      term: value,
    }));
  };

  const selectAutocomplete = (option: AutocompleteOption): void => {
    const fieldsToLock = Object.keys(option.values) as Array<
      keyof AutocompleteOption["values"]
    >;

    setFilters((current) => ({
      ...current,
      ...option.values,
      term: option.label,
    }));
    setLockedFields(
      fieldsToLock.reduce<Partial<Record<keyof SearchFilters, boolean>>>(
        (current, field) => ({
          ...current,
          [field]: true,
        }),
        {}
      )
    );
    setSelectedAutocomplete(option);
    setAutocompleteOpen(false);
  };

  const clearAutocompleteSelection = (): void => {
    const fieldsToClear = Object.keys(selectedAutocomplete?.values ?? {}) as Array<
      keyof AutocompleteOption["values"]
    >;

    setFilters((current) => {
      const next = {
        ...current,
        term: "",
      };

      fieldsToClear.forEach((field) => {
        next[field] = "";
      });

      return next;
    });
    setSelectedAutocomplete(null);
    setLockedFields({});
    setAutocompleteItems([]);
    setAutocompleteOpen(false);
  };

  const loadData = async (
    nextPageNumber = pageNumber,
    usePagination = paginationEnabled,
    nextPageSize = pageSize,
    nextFilters = filters,
    useSearch = searchApplied
  ): Promise<void> => {
    setLoading(true);
    try {
      const shouldSearch = useSearch && hasSearchCriteria(nextFilters);
      const response = shouldSearch
        ? await api.searchTransactions(
            toSearchRequest(nextFilters, nextPageNumber, nextPageSize)
          )
        : usePagination
          ? await api.getPagedTraditional(nextPageNumber, nextPageSize)
          : await api.getAll();

      setTransactions(response.data);
      setLastPageCount(response.data.length);
    } catch (error) {
      console.error("Failed to load transactions", error);
    } finally {
      setLoading(false);
    }
  };

  const enablePagination = async (): Promise<void> => {
    setPaginationEnabled(true);
    setPageNumber(1);
    await loadData(1, true);
  };

  const disablePagination = async (): Promise<void> => {
    setPaginationEnabled(false);
    setPageNumber(1);
    await loadData(1, false);
  };

  const changePage = async (nextPageNumber: number): Promise<void> => {
    setPageNumber(nextPageNumber);
    await loadData(nextPageNumber, true);
  };

  const changePageSize = async (
    event: React.ChangeEvent<HTMLSelectElement>
  ): Promise<void> => {
    const nextPageSize = Number(event.target.value);
    setPageSize(nextPageSize);
    setPageNumber(1);

    if (paginationEnabled || searchApplied) {
      await loadData(1, true, nextPageSize);
    }
  };

  const searchTransactions = async (
    event: React.FormEvent<HTMLFormElement>
  ): Promise<void> => {
    event.preventDefault();
    setSearchApplied(true);
    setPaginationEnabled(true);
    setPageNumber(1);
    await loadData(1, true, pageSize, filters, true);
  };

  const clearSearch = async (): Promise<void> => {
    const resetFilters = emptyFilters();
    setFilters(resetFilters);
    setSearchApplied(false);
    setAutocompleteItems([]);
    setAutocompleteOpen(false);
    setSelectedAutocomplete(null);
    setLockedFields({});
    setPageNumber(1);
    await loadData(1, paginationEnabled, pageSize, resetFilters, false);
  };

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void loadData(1, false);
    }, 0);

    return () => window.clearTimeout(timeoutId);
    // Initial load should run once with the non-paged endpoint.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const term = filters.term.trim();

    if (selectedAutocomplete || term.length < 2) {
      const timeoutId = window.setTimeout(() => {
        setAutocompleteItems([]);
        setAutocompleteOpen(false);
        setAutocompleteLoading(false);
      }, 0);

      return () => window.clearTimeout(timeoutId);
    }

    const timeoutId = window.setTimeout(async () => {
      setAutocompleteLoading(true);
      try {
        const response = await api.autocomplete(term);
        const suggestions = response.data
          .map(toAutocompleteOption)
          .filter((item) => item.label.trim().length > 0)
          .slice(0, 8);

        setAutocompleteItems(suggestions);
        setAutocompleteOpen(suggestions.length > 0);
      } catch (error) {
        console.error("Failed to load autocomplete suggestions", error);
        setAutocompleteItems([]);
        setAutocompleteOpen(false);
      } finally {
        setAutocompleteLoading(false);
      }
    }, 300);

    return () => window.clearTimeout(timeoutId);
  }, [filters.term, selectedAutocomplete]);

  return (
    <>
      <header className="app-bar">
        <div className="container d-flex align-items-center justify-content-between">
          <div className="brand">
            <span className="brand-mark">YL</span>
            <span>
              Yuan Li Bank
              <small>Transaction Console</small>
            </span>
          </div>
        </div>
      </header>

      <main className="container py-4">
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
          <div>
            <h1 className="page-title h3">Transactions</h1>
            <p className="page-subtitle">
              Review, record and manage account activity in real time.
            </p>
          </div>

          <button
            className="btn plus-button"
            onClick={onCreateNew}
            disabled={loading}
            title="New transaction"
            aria-label="New transaction"
          >
            <span className="plus-icon">+</span>
            <span>New transaction</span>
          </button>
        </div>

        <form className="card app-card search-card mb-4" onSubmit={searchTransactions}>
          <div className="card-header d-flex flex-wrap align-items-center justify-content-between gap-2">
            <span>Indexed search</span>
            <span className="header-hint">
              {searchApplied ? "Search filters active" : "Ready for MongoDB indexes"}
            </span>
          </div>

          <div className="card-body p-4">
            <div className="search-grid">
              <div className="search-term-field">
                <label className="form-label">Search</label>
                <div className="autocomplete-field">
                  <input
                    className="form-control autocomplete-input"
                    placeholder="Customer ID, merchant, category, or note"
                    value={filters.term}
                    onChange={(event) => changeSearchTerm(event.target.value)}
                    onFocus={() =>
                      setAutocompleteOpen(autocompleteItems.length > 0)
                    }
                    readOnly={selectedAutocomplete !== null}
                    aria-autocomplete="list"
                  />

                  {selectedAutocomplete && (
                    <button
                      type="button"
                      className="autocomplete-clear"
                      onClick={clearAutocompleteSelection}
                      aria-label="Clear selected autocomplete value"
                    >
                      x
                    </button>
                  )}

                  {(autocompleteOpen || autocompleteLoading) && (
                    <div className="autocomplete-menu">
                      {autocompleteLoading ? (
                        <div className="autocomplete-empty">Searching...</div>
                      ) : (
                        autocompleteItems.map((item) => (
                          <button
                            type="button"
                            className="autocomplete-item"
                            key={`${item.label}-${JSON.stringify(item.values)}`}
                            onMouseDown={(event) => event.preventDefault()}
                            onClick={() => selectAutocomplete(item)}
                          >
                            <span>{item.label}</span>
                            {Object.keys(item.values).length > 0 && (
                              <small>
                                {Object.keys(item.values).join(", ")}
                              </small>
                            )}
                          </button>
                        ))
                      )}
                    </div>
                  )}
                </div>
              </div>

              <div className="search-term-field">
                <label className="form-label">Note</label>
                <input
                  className="form-control"
                  placeholder="Search any word or phrase inside the note"
                  value={filters.note}
                  onChange={(event) => updateFilter("note", event.target.value)}
                  readOnly={lockedFields.note}
                />
              </div>

              <div>
                <label className="form-label">Customer</label>
                <input
                  className="form-control"
                  placeholder="CUST-00001"
                  value={filters.customerId}
                  onChange={(event) =>
                    updateFilter("customerId", event.target.value)
                  }
                  readOnly={lockedFields.customerId}
                />
              </div>

              <div>
                <label className="form-label">Account</label>
                <input
                  className="form-control"
                  placeholder="ACCT-00001"
                  value={filters.accountId}
                  onChange={(event) =>
                    updateFilter("accountId", event.target.value)
                  }
                />
              </div>

              <div>
                <label className="form-label">Merchant</label>
                <input
                  className="form-control"
                  placeholder="Amazon"
                  value={filters.merchant}
                  onChange={(event) => updateFilter("merchant", event.target.value)}
                  readOnly={lockedFields.merchant}
                />
              </div>

              <div>
                <label className="form-label">Category</label>
                <input
                  className="form-control"
                  placeholder="Groceries"
                  value={filters.merchantCategory}
                  onChange={(event) =>
                    updateFilter("merchantCategory", event.target.value)
                  }
                  readOnly={lockedFields.merchantCategory}
                />
              </div>

              <div>
                <label className="form-label">City</label>
                <input
                  className="form-control"
                  placeholder="Phoenix"
                  value={filters.city}
                  onChange={(event) => updateFilter("city", event.target.value)}
                />
              </div>

              <div>
                <label className="form-label">State</label>
                <input
                  className="form-control"
                  placeholder="AZ"
                  maxLength={2}
                  value={filters.state}
                  onChange={(event) => updateFilter("state", event.target.value)}
                />
              </div>

              <div>
                <label className="form-label">Channel</label>
                <select
                  className="form-select"
                  value={filters.channel}
                  onChange={(event) => updateFilter("channel", event.target.value)}
                >
                  <option value="">Any channel</option>
                  <option value="POS">POS</option>
                  <option value="Online">Online</option>
                  <option value="ATM">ATM</option>
                  <option value="Transfer">Transfer</option>
                  <option value="Mobile">Mobile</option>
                </select>
              </div>

              <div>
                <label className="form-label">From</label>
                <input
                  type="date"
                  className="form-control"
                  value={filters.dateFrom}
                  onChange={(event) => updateFilter("dateFrom", event.target.value)}
                />
              </div>

              <div>
                <label className="form-label">To</label>
                <input
                  type="date"
                  className="form-control"
                  value={filters.dateTo}
                  onChange={(event) => updateFilter("dateTo", event.target.value)}
                />
              </div>

              <div>
                <label className="form-label">Min amount</label>
                <input
                  type="number"
                  step="0.01"
                  className="form-control"
                  placeholder="0.00"
                  value={filters.minAmount}
                  onChange={(event) =>
                    updateFilter("minAmount", event.target.value)
                  }
                />
              </div>

              <div>
                <label className="form-label">Max amount</label>
                <input
                  type="number"
                  step="0.01"
                  className="form-control"
                  placeholder="500.00"
                  value={filters.maxAmount}
                  onChange={(event) =>
                    updateFilter("maxAmount", event.target.value)
                  }
                />
              </div>

              <div>
                <label className="form-label">Scope</label>
                <select
                  className="form-select"
                  value={filters.isInternational}
                  onChange={(event) =>
                    updateFilter("isInternational", event.target.value)
                  }
                >
                  <option value="">All transactions</option>
                  <option value="false">Domestic only</option>
                  <option value="true">International only</option>
                </select>
              </div>
            </div>

            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mt-4">
              <span className="search-summary">
                {searchApplied
                  ? `Showing indexed results for ${transactions.length} records on this page`
                  : "Use broad search with precise filters for indexed lookups"}
              </span>

              <div className="d-flex gap-2">
                <button
                  type="button"
                  className="btn btn-light"
                  onClick={clearSearch}
                  disabled={loading || !hasSearchCriteria(filters)}
                >
                  Clear
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={loading || !hasSearchCriteria(filters)}
                >
                  Search
                </button>
              </div>
            </div>
          </div>
        </form>

        <div className="table-toolbar d-flex flex-wrap justify-content-between align-items-center gap-3 mb-3">
          <div>
            <h2 className="toolbar-title">Transaction results</h2>
            <span className="page-status">
              {transactions.length}{" "}
              {transactions.length === 1 ? "transaction" : "transactions"} loaded
            </span>
          </div>

          <div className="d-flex flex-wrap align-items-center gap-2">
            {(paginationEnabled || searchApplied) && (
              <select
                className="form-select page-size-select"
                value={pageSize}
                onChange={changePageSize}
                disabled={loading}
                aria-label="Page size"
              >
                <option value={10}>10 per page</option>
                <option value={20}>20 per page</option>
                <option value={50}>50 per page</option>
                <option value={100}>100 per page</option>
              </select>
            )}

            <button
              className={
                paginationEnabled ? "btn btn-primary" : "btn btn-outline-primary"
              }
              onClick={paginationEnabled ? disablePagination : enablePagination}
              disabled={loading}
            >
              {paginationEnabled ? "Disable pagination" : "Enable pagination"}
            </button>

            <button
              className="btn btn-outline-secondary"
              onClick={() => loadData()}
              disabled={loading}
            >
              {loading ? (
                <>
                  <span
                    className="spinner-border spinner-border-sm me-2"
                    role="status"
                    aria-hidden="true"
                  />
                  Refreshing...
                </>
              ) : (
                "Refresh"
              )}
            </button>
          </div>
        </div>

        <TransactionTable
          transactions={transactions}
          loading={loading}
          onRefresh={() => loadData()}
        />

        {(paginationEnabled || searchApplied) && (
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mt-3">
            <span className="page-status">
              Page {pageNumber} showing {transactions.length} of up to {pageSize}
            </span>

            <div className="btn-group">
              <button
                className="btn btn-outline-secondary"
                onClick={() => changePage(pageNumber - 1)}
                disabled={loading || pageNumber === 1}
              >
                Previous
              </button>
              <button
                className="btn btn-outline-secondary"
                onClick={() => changePage(pageNumber + 1)}
                disabled={loading || lastPageCount < pageSize}
              >
                Next
              </button>
            </div>
          </div>
        )}
      </main>
    </>
  );
}

export default TransactionsPage;
