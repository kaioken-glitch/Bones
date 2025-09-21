import React from 'react'

export default function Main({ children, className = "" }) {
    return (
        <div className={`main w-screen min-h-[706px]
        flex flex-col justify-start items-center
        overflow-y-auto scrollbar-hide
        px-4 py-2 overflow-x-hidden select-none ${className}`}>
            {children}
        </div>
    )
}
