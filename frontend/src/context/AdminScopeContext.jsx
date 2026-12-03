import React, { createContext, useContext, useState } from 'react';

const SCOPE_STORAGE_KEY = 'cloudforms_admin_analytics_scope';
const VALID_SCOPES = ['live', 'test', 'all'];

const AdminScopeContext = createContext({
  scope: 'live',
  setScope: () => {},
  analyticsMeta: null,
  setAnalyticsMeta: () => {},
});

function readInitialScope() {
  try {
    const saved = sessionStorage.getItem(SCOPE_STORAGE_KEY);
    if (saved && VALID_SCOPES.includes(saved)) {
      return saved;
    }
  } catch (_) {
    // Ignore storage restriction errors
  }
  return 'live';
}

export const AdminScopeProvider = ({ children }) => {
  const [scope, setScopeState] = useState(readInitialScope);
  const [analyticsMeta, setAnalyticsMeta] = useState(null);

  const setScope = (nextScope) => {
    const normalized = VALID_SCOPES.includes(nextScope) ? nextScope : 'live';
    setScopeState(normalized);
    try {
      sessionStorage.setItem(SCOPE_STORAGE_KEY, normalized);
    } catch (_) {
      // Ignore storage errors
    }
  };

  return (
    <AdminScopeContext.Provider
      value={{
        scope,
        setScope,
        analyticsMeta,
        setAnalyticsMeta,
      }}
    >
      {children}
    </AdminScopeContext.Provider>
  );
};

export const useAdminScope = () => useContext(AdminScopeContext);
