import {
    closestCenter, DndContext, KeyboardSensor, PointerSensor, useSensor, useSensors
} from '@dnd-kit/core';
import {
    arrayMove, sortableKeyboardCoordinates, SortableContext, useSortable, verticalListSortingStrategy
} from '@dnd-kit/sortable';
import { GripVertical } from 'lucide-react';

let nextItemId = 0;

export function createPackageItem() {
    return { id: `new-${++nextItemId}`, serviceId: '', defaultQuantity: 1 };
}

export function SortablePackageItems({ items, onReorder, children }) {
    const sensors = useSensors(
        useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
        useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
    );
    const ids = items.map(item => item.id);

    const handleDragEnd = ({ active, over }) => {
        if (!over || active.id === over.id) return;
        const from = ids.indexOf(active.id);
        const to = ids.indexOf(over.id);
        if (from !== -1 && to !== -1) {
            onReorder(arrayMove(items, from, to));
        }
    };

    return (
        <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
            accessibility={{
                screenReaderInstructions: {
                    draggable: 'Nhấn phím cách để nhấc dòng. Dùng phím mũi tên để di chuyển, phím cách để thả, hoặc Escape để hủy.'
                },
                announcements: {
                    onDragStart: ({ active }) => `Đã nhấc dòng ${ids.indexOf(active.id) + 1}.`,
                    onDragOver: ({ over }) => over ? `Vị trí ${ids.indexOf(over.id) + 1}.` : undefined,
                    onDragEnd: ({ over }) => over ? `Đã thả tại vị trí ${ids.indexOf(over.id) + 1}.` : 'Đã hủy di chuyển.',
                    onDragCancel: () => 'Đã hủy di chuyển.'
                }
            }}
        >
            <SortableContext items={ids} strategy={verticalListSortingStrategy}>
                {children}
            </SortableContext>
        </DndContext>
    );
}

export function SortablePackageItem({ as: Row = 'div', id, disabled, label, className, children }) {
    const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
        id, disabled
    });
    const handle = (
        <button
            type="button"
            ref={setActivatorNodeRef}
            {...attributes}
            {...listeners}
            aria-label={label}
            title={label}
            disabled={disabled}
            className="shrink-0 touch-none cursor-grab rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-700 active:cursor-grabbing disabled:cursor-default disabled:opacity-40"
        >
            <GripVertical aria-hidden="true" className="h-5 w-5" />
        </button>
    );

    return (
        <Row
            ref={setNodeRef}
            className={className}
            style={{
                transform: transform ? `translate3d(${transform.x}px, ${transform.y}px, 0)` : undefined,
                transition,
                position: isDragging ? 'relative' : undefined,
                zIndex: isDragging ? 1 : undefined,
                backgroundColor: isDragging ? 'white' : undefined
            }}
        >
            {children(handle)}
        </Row>
    );
}
