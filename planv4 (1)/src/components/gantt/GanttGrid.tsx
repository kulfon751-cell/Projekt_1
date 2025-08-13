import React, { useMemo, useRef, useEffect, useState, useCallback } from 'react';
import { FixedSizeList as List } from 'react-window';
import { format, addHours, differenceInHours, startOfHour } from 'date-fns';
import { pl } from 'date-fns/locale';
import { useAppStore } from '@/store/app-store';
import { packOperationsIntoLanes, LANE_HEIGHT, LANE_GAP, ROW_GAP } from '@/lib/lane-packing';
import { getResourceColor, getOrderColor } from '@/lib/colors';
import { GanttRow, ProductionOperation, RouteConnection } from '@/lib/types';

const MACHINE_COLUMN_WIDTH = 200;
const HOUR_MARKS_HEIGHT = 40;
const VIRTUALIZATION_THRESHOLD = 500;

interface GanttRowData {
  rows: GanttRow[];
  viewState: any;
  timeRange: any;
  onOperationClick: (operation: ProductionOperation) => void;
}

// Virtualized row component
const VirtualizedRow = React.memo(({ index, style, data }: { index: number; style: any; data: GanttRowData }) => {
  const { rows, viewState, timeRange, onOperationClick } = data;
  const row = rows[index];
  
  if (!row) return null;
  
  const getOperationPosition = (operation: ProductionOperation, laneIndex: number) => {
    const startHours = differenceInHours(operation.startTime, viewState.startTime);
    const durationHours = differenceInHours(operation.endTime, operation.startTime);
    
    return {
      left: startHours * viewState.pixelsPerHour,
      width: Math.max(durationHours * viewState.pixelsPerHour, 2),
      top: laneIndex * (LANE_HEIGHT + LANE_GAP),
      height: LANE_HEIGHT
    };
  };
  
  return (
    <div style={style} className="relative">
      {/* Machine column */}
      <div 
        className="absolute left-0 top-0 px-4 py-2 border-b border-gray-100 dark:border-gray-800 flex items-center bg-white dark:bg-gray-900"
        style={{ width: MACHINE_COLUMN_WIDTH, height: row.height }}
      >
        <div 
          className="w-4 h-4 rounded-full mr-3 flex-shrink-0"
          style={{ backgroundColor: getResourceColor(row.resourceName) }}
        />
        <div className="font-medium text-gray-900 dark:text-gray-100 truncate">
          {row.resourceName}
        </div>
      </div>
      
      {/* Operations */}
      <div 
        className="absolute top-0"
        style={{ 
          left: MACHINE_COLUMN_WIDTH, 
          width: timeRange.totalWidth,
          height: row.height 
        }}
      >
        {row.lanes.map((lane, laneIndex) =>
          lane.map((operation) => {
            const pos = getOperationPosition(operation, laneIndex);
            const isSelectedOrder = viewState.selectedOrderIds.includes(operation.orderNo);
            const barColor = viewState.selectedOrderIds.length > 0 && isSelectedOrder
              ? getOrderColor(operation.orderNo)
              : getResourceColor(operation.resource);
            
            return (
              <div
                key={operation.id}
                className="absolute rounded px-2 py-1 text-white text-xs font-medium cursor-pointer hover:opacity-80 transition-opacity"
                style={{
                  left: pos.left,
                  top: pos.top,
                  width: pos.width,
                  height: pos.height,
                  backgroundColor: barColor,
                  minWidth: '2px'
                }}
                onClick={() => onOperationClick(operation)}
                title={`${operation.orderNo} - ${operation.resource}\n${format(operation.startTime, 'dd.MM.yyyy HH:mm')} - ${format(operation.endTime, 'dd.MM.yyyy HH:mm')}`}
              >
                <div className="truncate">
                  {operation.orderNo}
                  {operation.opNo && ` (${operation.opNo})`}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
});

VirtualizedRow.displayName = 'VirtualizedRow';

export function GanttGrid() {
  const { operations, viewState, updateViewState } = useAppStore();
  const containerRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<List>(null);
  const [scrollLeft, setScrollLeft] = useState(0);

  // Calculate time range and dimensions
  const timeRange = useMemo(() => {
    const totalHours = differenceInHours(viewState.endTime, viewState.startTime);
    const totalWidth = Math.max(totalHours * viewState.pixelsPerHour, 800);
    return { totalHours, totalWidth };
  }, [viewState]);

  // Group operations by resource and pack into lanes
  const ganttRows = useMemo((): GanttRow[] => {
    const resourceMap = new Map<string, ProductionOperation[]>();
    
    // Apply filters
    let filteredOps = operations;
    
    if (viewState.selectedOrderIds.length > 0) {
      filteredOps = filteredOps.filter(op => viewState.selectedOrderIds.includes(op.orderNo));
    }
    
    if (viewState.resourceFilters.length > 0) {
      filteredOps = filteredOps.filter(op => viewState.resourceFilters.includes(op.resource));
    }
    
    if (viewState.partNoFilters.length > 0) {
      filteredOps = filteredOps.filter(op => op.partNo && viewState.partNoFilters.includes(op.partNo));
    }
    
    if (viewState.opNoFilters.length > 0) {
      filteredOps = filteredOps.filter(op => op.opNo && viewState.opNoFilters.includes(op.opNo));
    }
    
    // Group by resource
    filteredOps.forEach(op => {
      if (!resourceMap.has(op.resource)) {
        resourceMap.set(op.resource, []);
      }
      resourceMap.get(op.resource)!.push(op);
    });

    // Create rows with lane packing
    let currentTop = 0;
    const rows: GanttRow[] = [];

    for (const [resource, ops] of resourceMap.entries()) {
      const lanes = packOperationsIntoLanes(ops);
      const rowHeight = Math.max(lanes.length * LANE_HEIGHT + (lanes.length - 1) * LANE_GAP, LANE_HEIGHT);
      
      rows.push({
        resourceId: resource,
        resourceName: resource,
        top: currentTop,
        height: rowHeight,
        lanes
      });
      
      currentTop += rowHeight + ROW_GAP;
    }

    return rows;
  }, [operations, viewState]);

  // Calculate total height
  const totalHeight = useMemo(() => {
    if (ganttRows.length === 0) return 200;
    const lastRow = ganttRows[ganttRows.length - 1];
    return lastRow.top + lastRow.height + ROW_GAP;
  }, [ganttRows]);

  // Generate hour marks
  const hourMarks = useMemo(() => {
    const marks = [];
    const startHour = startOfHour(viewState.startTime);
    
    for (let i = 0; i <= timeRange.totalHours; i++) {
      const markTime = addHours(startHour, i);
      const x = i * viewState.pixelsPerHour;
      
      marks.push({
        time: markTime,
        x,
        isMainMark: i % 24 === 0 || i === 0
      });
    }
    
    return marks;
  }, [viewState.startTime, timeRange.totalHours, viewState.pixelsPerHour]);

  // Current time line
  const currentTimePosition = useMemo(() => {
    const now = new Date();
    if (now < viewState.startTime || now > viewState.endTime) return null;
    
    const hoursFromStart = differenceInHours(now, viewState.startTime);
    return hoursFromStart * viewState.pixelsPerHour;
  }, [viewState]);

  // Generate route connections for selected orders
  const routeConnections = useMemo((): RouteConnection[] => {
    if (viewState.selectedOrderIds.length === 0) return [];
    
    const connections: RouteConnection[] = [];
    
    viewState.selectedOrderIds.forEach(orderNo => {
      const orderOps = operations
        .filter(op => op.orderNo === orderNo)
        .sort((a, b) => (a.sequence || 0) - (b.sequence || 0) || a.startTime.getTime() - b.startTime.getTime());
      
      for (let i = 0; i < orderOps.length - 1; i++) {
        connections.push({
          fromOperation: orderOps[i],
          toOperation: orderOps[i + 1],
          orderNo,
          color: getOrderColor(orderNo)
        });
      }
    });
    
    return connections;
  }, [operations, viewState.selectedOrderIds]);

  // Handle horizontal scroll synchronization
  const handleTimelineScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    const target = e.target as HTMLDivElement;
    setScrollLeft(target.scrollLeft);
  }, []);

  // Handle operation click
  const handleOperationClick = useCallback((operation: ProductionOperation) => {
    console.log('Operation clicked:', operation);
    // TODO: Show operation details modal
  }, []);

  // Auto-fit view to selected operations
  const autoFitView = useCallback(() => {
    if (viewState.selectedOrderIds.length === 0) return;
    
    const selectedOps = operations.filter(op => viewState.selectedOrderIds.includes(op.orderNo));
    if (selectedOps.length === 0) return;
    
    const startTimes = selectedOps.map(op => op.startTime.getTime());
    const endTimes = selectedOps.map(op => op.endTime.getTime());
    
    const minStart = new Date(Math.min(...startTimes));
    const maxEnd = new Date(Math.max(...endTimes));
    
    const totalHours = differenceInHours(maxEnd, minStart);
    const padding = Math.max(30, totalHours * 0.05 * 60); // 5% padding, minimum 30 minutes
    
    const paddedStart = new Date(minStart.getTime() - padding * 60 * 1000);
    const paddedEnd = new Date(maxEnd.getTime() + padding * 60 * 1000);
    
    const containerWidth = containerRef.current?.clientWidth || 800;
    const availableWidth = containerWidth - MACHINE_COLUMN_WIDTH - 50; // Account for scrollbar
    const optimalPixelsPerHour = Math.max(30, Math.min(300, availableWidth / differenceInHours(paddedEnd, paddedStart)));
    
    updateViewState({
      startTime: paddedStart,
      endTime: paddedEnd,
      pixelsPerHour: optimalPixelsPerHour
    });
  }, [operations, viewState.selectedOrderIds, updateViewState]);

  // Expose autoFitView to parent components
  useEffect(() => {
    (window as any).ganttAutoFit = autoFitView;
    return () => {
      delete (window as any).ganttAutoFit;
    };
  }, [autoFitView]);

  const useVirtualization = ganttRows.length > VIRTUALIZATION_THRESHOLD;

  return (
    <div className="flex-1 flex overflow-hidden" ref={containerRef}>
      {/* Timeline header */}
      <div className="absolute top-0 left-0 right-0 z-20">
        <div className="flex">
          {/* Machine column header */}
          <div 
            className="border-b border-gray-200 dark:border-gray-700 px-4 py-2 bg-gray-50 dark:bg-gray-800 flex-shrink-0"
            style={{ width: MACHINE_COLUMN_WIDTH, height: HOUR_MARKS_HEIGHT }}
          >
            <div className="font-medium text-gray-900 dark:text-gray-100">Maszyna</div>
          </div>
          
          {/* Timeline header */}
          <div 
            className="flex-1 overflow-hidden border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800"
            style={{ height: HOUR_MARKS_HEIGHT }}
          >
            <div 
              className="relative"
              style={{ 
                width: timeRange.totalWidth,
                transform: `translateX(-${scrollLeft}px)`
              }}
            >
              {hourMarks.map((mark, index) => (
                <div
                  key={index}
                  className="absolute top-0 bottom-0 flex flex-col justify-center"
                  style={{ left: mark.x }}
                >
                  <div
                    className={`w-px bg-gray-300 dark:bg-gray-600 ${
                      mark.isMainMark ? 'h-full' : 'h-2'
                    }`}
                  />
                  {mark.isMainMark && (
                    <div className="absolute top-1 left-1 text-xs text-gray-600 dark:text-gray-400 whitespace-nowrap">
                      {format(mark.time, 'dd.MM HH:mm', { locale: pl })}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Main content area */}
      <div 
        className="flex-1 overflow-auto"
        style={{ marginTop: HOUR_MARKS_HEIGHT }}
        onScroll={handleTimelineScroll}
      >
        <div
          className="relative"
          style={{
            width: Math.max(timeRange.totalWidth + MACHINE_COLUMN_WIDTH, containerRef.current?.clientWidth || 800),
            height: totalHeight
          }}
        >
          {/* Grid background */}
          <div className="absolute inset-0">
            {/* Vertical grid lines */}
            {hourMarks.map((mark, index) => (
              <div
                key={`v-${index}`}
                className={`absolute top-0 bottom-0 ${
                  mark.isMainMark 
                    ? 'border-l border-gray-300 dark:border-gray-600' 
                    : 'border-l border-gray-100 dark:border-gray-700'
                }`}
                style={{ left: mark.x + MACHINE_COLUMN_WIDTH }}
              />
            ))}
          </div>

          {/* Route connections */}
          <svg 
            className="absolute inset-0 pointer-events-none z-10"
            style={{ left: MACHINE_COLUMN_WIDTH }}
          >
            {routeConnections.map((connection, index) => {
              const fromRow = ganttRows.find(r => r.resourceName === connection.fromOperation.resource);
              const toRow = ganttRows.find(r => r.resourceName === connection.toOperation.resource);
              
              if (!fromRow || !toRow) return null;
              
              const fromX = differenceInHours(connection.fromOperation.endTime, viewState.startTime) * viewState.pixelsPerHour;
              const fromY = fromRow.top + LANE_HEIGHT / 2;
              const toX = differenceInHours(connection.toOperation.startTime, viewState.startTime) * viewState.pixelsPerHour;
              const toY = toRow.top + LANE_HEIGHT / 2;
              
              return (
                <line
                  key={index}
                  x1={fromX}
                  y1={fromY}
                  x2={toX}
                  y2={toY}
                  stroke={connection.color}
                  strokeWidth="2"
                  strokeDasharray="5,5"
                  opacity="0.7"
                />
              );
            })}
          </svg>

          {/* Operations and machines */}
          {useVirtualization ? (
            <List
              ref={listRef}
              height={Math.min(totalHeight, window.innerHeight - 200)}
              itemCount={ganttRows.length}
              itemSize={(index) => ganttRows[index]?.height + ROW_GAP || LANE_HEIGHT + ROW_GAP}
              itemData={{
                rows: ganttRows,
                viewState,
                timeRange,
                onOperationClick: handleOperationClick
              }}
            >
              {VirtualizedRow}
            </List>
          ) : (
            ganttRows.map((row, index) => (
              <VirtualizedRow
                key={row.resourceId}
                index={index}
                style={{
                  position: 'absolute',
                  top: row.top,
                  left: 0,
                  right: 0,
                  height: row.height
                }}
                data={{
                  rows: ganttRows,
                  viewState,
                  timeRange,
                  onOperationClick: handleOperationClick
                }}
              />
            ))
          )}

          {/* Current time line */}
          {currentTimePosition && (
            <div
              className="absolute top-0 bottom-0 w-0.5 bg-red-500 z-20 pointer-events-none"
              style={{ left: currentTimePosition + MACHINE_COLUMN_WIDTH }}
            >
              <div className="absolute -top-2 -left-1 w-3 h-3 bg-red-500 rounded-full" />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}