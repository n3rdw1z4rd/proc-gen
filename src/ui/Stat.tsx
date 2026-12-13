import type { Signal } from '@n3rdw1z4rd/smoke-ui';
import { COLOR_FG_MUTED, Row } from '@n3rdw1z4rd/smoke-ui-components';

/**
 * A read-only label and value, like lil-gui's `.listen()`.
 *
 * From protolife's Stat, with crumbledeep's `color`; apparatus, ng, particles (Stats), voxel-crawler
 * (PerfLine) and voxel-editor (StatusBar) each built a readout too.
 */
export const Stat = ({ label, value, color }: {
    label: string,
    value: Signal<string> | Signal<number> | string | number,
    color?: string,
}) => (
    <Row label={label}>
        <span style={{ color: color ?? COLOR_FG_MUTED }}>{value}</span>
    </Row>
);
