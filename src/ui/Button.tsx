import type { Signal } from '@n3rdw1z4rd/smoke-ui';
import { COLOR_ACCENT, COLOR_BG, COLOR_BG_ELEVATED, COLOR_BORDER, COLOR_FG, RADIUS_SM, SPACING_SM } from '@n3rdw1z4rd/smoke-ui-components';

/**
 * A button; `primary` fills it with the accent color.
 *
 * From protolife's Button; apparatus, ng and particles each built one too (Btn). `disabled` is set
 * as a property, not an attribute: smoke-ui's JSX sets attributes, and disabled="false" still disables.
 */
export const Button = ({ onClick, children, title, primary, disabled }: {
    onClick: () => void,
    children?: any,
    title?: string,
    primary?: boolean,
    disabled?: Signal<boolean>,
}) => {
    const button = (
        <button
            type="button"
            title={title ?? ''}
            onClick={onClick}
            style={{
                padding: `2px ${SPACING_SM}`,
                border: `1px solid ${primary ? COLOR_ACCENT : COLOR_BORDER}`,
                borderRadius: RADIUS_SM,
                cursor: 'pointer',
                color: primary ? COLOR_BG : COLOR_FG,
                background: primary ? COLOR_ACCENT : COLOR_BG_ELEVATED,
            }}
        >{children}</button>
    ) as HTMLButtonElement;

    if (disabled) {
        button.disabled = disabled.get();
        disabled.subscribe((value: boolean) => { button.disabled = value; });
    }

    return button;
};
