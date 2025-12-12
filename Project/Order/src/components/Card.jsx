import React from 'react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

const Card = ({ children, className, ...props }) => {
    return (
        <div
            className={twMerge("bg-white rounded-xl shadow-sm border border-gray-100 p-4", className)}
            {...props}
        >
            {children}
        </div>
    );
};

export default Card;
