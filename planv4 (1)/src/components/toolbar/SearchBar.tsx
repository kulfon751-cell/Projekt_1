import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Search, X, Target, ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useAppStore } from '@/store/app-store';
import { getOrderColor } from '@/lib/colors';

interface SearchSuggestion {
  id: string;
  label: string;
  type: 'order' | 'resource' | 'part';
}

export function SearchBar() {
  const { operations, viewState, updateViewState } = useAppStore();
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState<SearchSuggestion[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Generate suggestions based on search query
  const generateSuggestions = useCallback((query: string) => {
    if (!query.trim()) {
      setSuggestions([]);
      return;
    }

    const lowerQuery = query.toLowerCase();
    const allSuggestions: SearchSuggestion[] = [];

    // Get unique order numbers
    const orderNos = [...new Set(operations.map(op => op.orderNo))]
      .filter(orderNo => orderNo.toLowerCase().includes(lowerQuery))
      .slice(0, 10)
      .map(orderNo => ({
        id: orderNo,
        label: orderNo,
        type: 'order' as const
      }));

    // Get unique resources
    const resources = [...new Set(operations.map(op => op.resource))]
      .filter(resource => resource.toLowerCase().includes(lowerQuery))
      .slice(0, 5)
      .map(resource => ({
        id: resource,
        label: resource,
        type: 'resource' as const
      }));

    // Get unique part numbers
    const partNos = [...new Set(operations.map(op => op.partNo).filter(Boolean))]
      .filter(partNo => partNo!.toLowerCase().includes(lowerQuery))
      .slice(0, 5)
      .map(partNo => ({
        id: partNo!,
        label: partNo!,
        type: 'part' as const
      }));

    allSuggestions.push(...orderNos, ...resources, ...partNos);
    setSuggestions(allSuggestions.slice(0, 20));
  }, [operations]);

  // Handle search input change
  const handleSearchChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchQuery(value);
    generateSuggestions(value);
    setIsOpen(true);
  }, [generateSuggestions]);

  // Handle suggestion selection
  const handleSuggestionSelect = useCallback((suggestion: SearchSuggestion) => {
    if (suggestion.type === 'order') {
      const newSelectedIds = [...viewState.selectedOrderIds];
      if (!newSelectedIds.includes(suggestion.id)) {
        newSelectedIds.push(suggestion.id);
        updateViewState({ selectedOrderIds: newSelectedIds });
      }
    } else if (suggestion.type === 'resource') {
      const newResourceFilters = [...viewState.resourceFilters];
      if (!newResourceFilters.includes(suggestion.id)) {
        newResourceFilters.push(suggestion.id);
        updateViewState({ resourceFilters: newResourceFilters });
      }
    } else if (suggestion.type === 'part') {
      const newPartFilters = [...viewState.partNoFilters];
      if (!newPartFilters.includes(suggestion.id)) {
        newPartFilters.push(suggestion.id);
        updateViewState({ partNoFilters: newPartFilters });
      }
    }
    
    setSearchQuery('');
    setSuggestions([]);
    setIsOpen(false);
  }, [viewState, updateViewState]);

  // Handle paste of multiple IDs
  const handlePaste = useCallback((e: React.ClipboardEvent) => {
    const pastedText = e.clipboardData.getData('text');
    const ids = pastedText
      .split(/[,;\s\n]+/)
      .map(id => id.trim())
      .filter(id => id.length > 0);

    if (ids.length > 1) {
      e.preventDefault();
      const validOrderIds = ids.filter(id => 
        operations.some(op => op.orderNo === id)
      );
      
      if (validOrderIds.length > 0) {
        const newSelectedIds = [...new Set([...viewState.selectedOrderIds, ...validOrderIds])];
        updateViewState({ selectedOrderIds: newSelectedIds });
        setSearchQuery('');
        setIsOpen(false);
      }
    }
  }, [operations, viewState.selectedOrderIds, updateViewState]);

  // Remove selected order
  const removeSelectedOrder = useCallback((orderId: string) => {
    const newSelectedIds = viewState.selectedOrderIds.filter(id => id !== orderId);
    updateViewState({ selectedOrderIds: newSelectedIds });
  }, [viewState.selectedOrderIds, updateViewState]);

  // Clear all selections
  const clearAllSelections = useCallback(() => {
    updateViewState({ 
      selectedOrderIds: [],
      resourceFilters: [],
      partNoFilters: [],
      opNoFilters: []
    });
  }, [updateViewState]);

  // Auto-fit view to selected operations
  const autoFitView = useCallback(() => {
    if (typeof (window as any).ganttAutoFit === 'function') {
      (window as any).ganttAutoFit();
    }
  }, []);

  // Add all visible orders
  const addAllVisibleOrders = useCallback(() => {
    const visibleOrderIds = [...new Set(operations.map(op => op.orderNo))];
    updateViewState({ selectedOrderIds: visibleOrderIds });
  }, [operations, updateViewState]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const hasActiveFilters = viewState.selectedOrderIds.length > 0 || 
                          viewState.resourceFilters.length > 0 || 
                          viewState.partNoFilters.length > 0 || 
                          viewState.opNoFilters.length > 0;

  return (
    <div className="relative" ref={dropdownRef}>
      <div className="flex items-center gap-2">
        {/* Search input */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            ref={inputRef}
            type="text"
            value={searchQuery}
            onChange={handleSearchChange}
            onPaste={handlePaste}
            placeholder="Szukaj zleceń, maszyn, partii..."
            className="pl-10 pr-4 py-2 w-80 rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            onFocus={() => setIsOpen(true)}
          />
          {searchQuery && (
            <button
              onClick={() => {
                setSearchQuery('');
                setSuggestions([]);
                setIsOpen(false);
              }}
              className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Action buttons */}
        <Button
          variant="secondary"
          size="sm"
          onClick={autoFitView}
          disabled={viewState.selectedOrderIds.length === 0}
          title="Dopasuj widok do wybranych zleceń"
        >
          <Target className="h-4 w-4" />
        </Button>

        <Button
          variant="secondary"
          size="sm"
          onClick={addAllVisibleOrders}
          title="Dodaj wszystkie widoczne zlecenia"
        >
          Dodaj wszystkie
        </Button>

        {hasActiveFilters && (
          <Button
            variant="danger"
            size="sm"
            onClick={clearAllSelections}
            title="Wyczyść wszystkie filtry"
          >
            Wyczyść
          </Button>
        )}
      </div>

      {/* Suggestions dropdown */}
      {isOpen && suggestions.length > 0 && (
        <div className="absolute top-full left-0 mt-1 w-80 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-md shadow-lg z-50 max-h-60 overflow-y-auto">
          {suggestions.map((suggestion) => (
            <button
              key={`${suggestion.type}-${suggestion.id}`}
              onClick={() => handleSuggestionSelect(suggestion)}
              className="w-full px-4 py-2 text-left hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center justify-between"
            >
              <span className="text-gray-900 dark:text-gray-100">
                {suggestion.label}
              </span>
              <span className="text-xs text-gray-500 dark:text-gray-400 capitalize">
                {suggestion.type === 'order' && 'Zlecenie'}
                {suggestion.type === 'resource' && 'Maszyna'}
                {suggestion.type === 'part' && 'Partia'}
              </span>
            </button>
          ))}
        </div>
      )}

      {/* Selected items chips */}
      {(viewState.selectedOrderIds.length > 0 || viewState.resourceFilters.length > 0 || viewState.partNoFilters.length > 0) && (
        <div className="absolute top-full left-0 mt-1 w-full">
          <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-md p-3 shadow-lg">
            {/* Selected orders */}
            {viewState.selectedOrderIds.length > 0 && (
              <div className="mb-2">
                <div className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                  Wybrane zlecenia ({viewState.selectedOrderIds.length})
                </div>
                <div className="flex flex-wrap gap-1">
                  {viewState.selectedOrderIds.map(orderId => (
                    <div
                      key={orderId}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs text-white"
                      style={{ backgroundColor: getOrderColor(orderId) }}
                    >
                      <span>{orderId}</span>
                      <button
                        onClick={() => removeSelectedOrder(orderId)}
                        className="hover:bg-black hover:bg-opacity-20 rounded"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Selected resources */}
            {viewState.resourceFilters.length > 0 && (
              <div className="mb-2">
                <div className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                  Wybrane maszyny ({viewState.resourceFilters.length})
                </div>
                <div className="flex flex-wrap gap-1">
                  {viewState.resourceFilters.map(resource => (
                    <div
                      key={resource}
                      className="inline-flex items-center gap-1 px-2 py-1 bg-gray-200 dark:bg-gray-600 rounded text-xs"
                    >
                      <span>{resource}</span>
                      <button
                        onClick={() => {
                          const newFilters = viewState.resourceFilters.filter(r => r !== resource);
                          updateViewState({ resourceFilters: newFilters });
                        }}
                        className="hover:bg-gray-300 dark:hover:bg-gray-500 rounded"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Selected parts */}
            {viewState.partNoFilters.length > 0 && (
              <div>
                <div className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                  Wybrane partie ({viewState.partNoFilters.length})
                </div>
                <div className="flex flex-wrap gap-1">
                  {viewState.partNoFilters.map(partNo => (
                    <div
                      key={partNo}
                      className="inline-flex items-center gap-1 px-2 py-1 bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 rounded text-xs"
                    >
                      <span>{partNo}</span>
                      <button
                        onClick={() => {
                          const newFilters = viewState.partNoFilters.filter(p => p !== partNo);
                          updateViewState({ partNoFilters: newFilters });
                        }}
                        className="hover:bg-blue-200 dark:hover:bg-blue-800 rounded"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}