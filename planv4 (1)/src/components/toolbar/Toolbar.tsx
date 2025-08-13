import React from 'react';
import { Upload, Download, Trash2, Calendar, ZoomIn, ZoomOut, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { SearchBar } from './SearchBar';
import { useAppStore } from '@/store/app-store';
import { addDays, startOfDay, endOfDay } from 'date-fns';

interface ToolbarProps {
  onImport: () => void;
  onLoadDemo: () => void;
  onExport: (format: 'png' | 'pdf' | 'csv') => void;
  onClearData: () => void;
}

export function Toolbar({ onImport, onLoadDemo, onExport, onClearData }: ToolbarProps) {
  const { userRole, operations, viewState, updateViewState } = useAppStore();
  const isAdmin = userRole === 'admin';

  const handleZoomIn = () => {
    updateViewState({ 
      pixelsPerHour: Math.min(viewState.pixelsPerHour * 1.5, 300) 
    });
  };

  const handleZoomOut = () => {
    updateViewState({ 
      pixelsPerHour: Math.max(viewState.pixelsPerHour / 1.5, 30) 
    });
  };

  const handleTimeRangePreset = (preset: 'today' | '7days' | '30days') => {
    const now = new Date();
    let startTime: Date;
    let endTime: Date;

    switch (preset) {
      case 'today':
        startTime = startOfDay(now);
        endTime = endOfDay(now);
        break;
      case '7days':
        startTime = startOfDay(now);
        endTime = endOfDay(addDays(now, 7));
        break;
      case '30days':
        startTime = startOfDay(now);
        endTime = endOfDay(addDays(now, 30));
        break;
    }

    updateViewState({ startTime, endTime });
  };

  const handleResetView = () => {
    if (operations.length === 0) return;

    // Find data range
    const startTimes = operations.map(op => op.startTime.getTime());
    const endTimes = operations.map(op => op.endTime.getTime());
    
    const dataStart = new Date(Math.min(...startTimes));
    const dataEnd = new Date(Math.max(...endTimes));
    
    // Add 10% padding
    const totalMs = dataEnd.getTime() - dataStart.getTime();
    const padding = totalMs * 0.1;
    
    const paddedStart = new Date(dataStart.getTime() - padding);
    const paddedEnd = new Date(dataEnd.getTime() + padding);

    updateViewState({
      startTime: paddedStart,
      endTime: paddedEnd,
      pixelsPerHour: 60,
      selectedOrderIds: [],
      resourceFilters: [],
      partNoFilters: [],
      opNoFilters: []
    });
  };

  return (
    <div className="sticky top-16 z-30 border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900">
      {/* Main toolbar */}
      <div className="px-6 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            {/* Import controls - Admin only */}
            <div className="flex items-center gap-2 border-r border-gray-200 dark:border-gray-700 pr-4">
              <Button
                size="sm"
                onClick={onImport}
                disabled={!isAdmin}
                className="flex items-center gap-2"
                title={!isAdmin ? 'Dostęp tylko dla administratora' : 'Załaduj dane CSV/XLSX'}
              >
                <Upload className="h-4 w-4" />
                Załaduj CSV/XLSX
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={onLoadDemo}
                disabled={!isAdmin}
                title={!isAdmin ? 'Dostęp tylko dla administratora' : 'Załaduj dane demonstracyjne'}
              >
                Demo
              </Button>
              <Button
                variant="danger"
                size="sm"
                onClick={onClearData}
                disabled={!isAdmin || operations.length === 0}
                title={!isAdmin ? 'Dostęp tylko dla administratora' : 'Wyczyść wszystkie dane'}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>

            {/* View controls */}
            <div className="flex items-center gap-2 border-r border-gray-200 dark:border-gray-700 pr-4">
              <Button
                variant="ghost"
                size="sm"
                onClick={handleZoomOut}
                disabled={viewState.pixelsPerHour <= 30}
                title="Pomniejsz"
              >
                <ZoomOut className="h-4 w-4" />
              </Button>
              <span className="text-sm text-gray-600 dark:text-gray-400 px-2 min-w-[60px] text-center">
                {viewState.pixelsPerHour.toFixed(0)}px/h
              </span>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleZoomIn}
                disabled={viewState.pixelsPerHour >= 300}
                title="Powiększ"
              >
                <ZoomIn className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleResetView}
                disabled={operations.length === 0}
                title="Resetuj widok do zakresu danych"
              >
                <RotateCcw className="h-4 w-4" />
              </Button>
            </div>

            {/* Time range presets */}
            <div className="flex items-center gap-2 border-r border-gray-200 dark:border-gray-700 pr-4">
              <Calendar className="h-4 w-4 text-gray-500" />
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleTimeRangePreset('today')}
              >
                Dziś
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleTimeRangePreset('7days')}
              >
                7 dni
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleTimeRangePreset('30days')}
              >
                30 dni
              </Button>
            </div>

            {/* Current time range display */}
            <div className="text-sm text-gray-600 dark:text-gray-400">
              {viewState.startTime.toLocaleDateString('pl-PL')} - {viewState.endTime.toLocaleDateString('pl-PL')}
            </div>
          </div>

          {/* Export controls */}
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => onExport('png')}
              disabled={operations.length === 0}
              className="flex items-center gap-2"
            >
              <Download className="h-4 w-4" />
              PNG
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => onExport('pdf')}
              disabled={operations.length === 0}
              className="flex items-center gap-2"
            >
              <Download className="h-4 w-4" />
              PDF
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => onExport('csv')}
              disabled={operations.length === 0}
              className="flex items-center gap-2"
            >
              <Download className="h-4 w-4" />
              CSV
            </Button>
          </div>
        </div>
      </div>

      {/* Search bar */}
      <div className="px-6 py-3 border-t border-gray-100 dark:border-gray-800">
        <SearchBar />
      </div>
    </div>
  );
}