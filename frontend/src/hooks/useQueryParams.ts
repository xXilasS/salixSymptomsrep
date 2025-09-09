import { useMemo } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * Custom hook to parse and access query parameters from the URL
 * Similar to React Router's useParams but for query string parameters
 */
export function useParams() {
  const { search } = useLocation();
  
  return useMemo(() => {
    const params = new URLSearchParams(search);
    
    return {
      get: (param: string) => params.get(param),
      getAll: (param: string) => params.getAll(param),
      has: (param: string) => params.has(param),
      toString: () => params.toString(),
      entries: () => Array.from(params.entries()),
      keys: () => Array.from(params.keys()),
      values: () => Array.from(params.values()),
    };
  }, [search]);
}

export default useParams;