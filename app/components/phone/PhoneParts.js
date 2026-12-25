import React from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';

/** A 44 px button of the phone layout. `plain`: on the bottom bar, no ground of its own */
export const IconButton = ({ icon, label, onClick, color = 'text-hud-main', plain = false, badge, ...rest }) => (
    <button type="button" onClick={onClick} aria-label={label} title={label} {...rest}
        className={`relative shrink-0 w-11 h-11 flex items-center justify-center rounded-xl text-xl ${plain ? '' : 'hud-gauge'} ${color}`}>
        <FontAwesomeIcon icon={icon} />
        {badge && <span className={`absolute top-1.5 right-1.5 w-2.5 h-2.5 rounded-full ${badge}`} />}
    </button>
);

/** One value under its name, over the scene */
export const Chip = ({ label, value, warn = false, onClick }) => {
    const Tag = onClick ? 'button' : 'div';
    return (
        <Tag type={onClick ? 'button' : undefined} onClick={onClick} data-hud-solid
            className="pointer-events-auto h-11 px-3 rounded-xl hud-gauge flex flex-col justify-center items-start text-left whitespace-nowrap select-none tabular-nums min-w-0">
            <span className="text-caption leading-[1.1] text-hud-secondary">{label}</span>
            <span className={`text-label leading-[1.2] font-semibold ${warn ? 'text-oRed' : 'text-hud-main'}`}>{value}</span>
        </Tag>
    );
};
