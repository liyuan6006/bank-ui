import { useState } from "react";

import NewTransactionPage from "./pages/NewTransactionPage";
import TransactionsPage from "./pages/TransactionsPage";

type AppView = "transactions" | "new-transaction";

function App() {
  const [view, setView] = useState<AppView>("transactions");

  if (view === "new-transaction") {
    return (
      <NewTransactionPage
        onBack={() => setView("transactions")}
        onSaved={() => setView("transactions")}
      />
    );
  }

  return <TransactionsPage onCreateNew={() => setView("new-transaction")} />;
}

export default App;
