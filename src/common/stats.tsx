import { Signal } from '@n3rdw1z4rd/smoke-ui';

export type StatValues = Record<string, string | number | boolean | null | undefined>;

/**
 * A small key/value readout in a corner of `parent`, in place of the old core's clock.showStats().
 */
export function createStats(parent: HTMLElement = document.body) {
    const text = new Signal('');

    const element = (
        <div style={{
            position: 'absolute',
            right: '4px',
            bottom: '4px',
            padding: '2px 4px',
            color: 'lightgray',
            background: 'rgba(0, 0, 0, 0.5)',
            whiteSpace: 'pre',
            pointerEvents: 'none',
        }}>{text}</div>
    ) as HTMLElement;

    parent.appendChild(element);

    return {
        element,
        update(values: StatValues) {
            const next = Object.entries(values).map(([key, value]) => `${key}: ${value}`).join('\n');
            if (next !== text.get()) text.set(next);
        },
    };
}
