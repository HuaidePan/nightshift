const paths={
 play:'M6 3 21 12 6 21Z',stop:'M5 5h14v14H5Z',
 pin:'M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0 M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 sun:'M2 17h20M5 21h14M6 14a6 6 0 1 1 12 0M12 2v2M2 13h1M21 13h1M4 5l1.6 1.6M20 5l-1.6 1.6',
 moon:'M21 15A9.5 9.5 0 0 1 9 3a9.5 9.5 0 1 0 12 12Z',
 rain:'M5 14a4 4 0 0 1 1-8 7 7 0 0 1 13 2 3.5 3.5 0 0 1 0 7M9 13l-2 6M14 14l-2 7M18 17l-1 3',
 menu:'M3 6h18M3 12h18M3 18h18',close:'M5 5l14 14M5 19 19 5',
 full:'M9 4H4v5M15 4h5v5M4 15v5h5M20 15v5h-5',
 mute:'M3 9v6h4l5 4V5L7 9ZM16 10l5 5M16 15l5-5',
 music:'M9 18V5l12-2v13M9 9l12-2M9 18a3.5 2.8 0 1 1-7 0 3.5 2.8 0 1 1 7 0M21 16a3.5 2.8 0 1 1-7 0 3.5 2.8 0 1 1 7 0',
 sfx:'M3 9v6h4l5 4V5L7 9ZM16 9q3 3 0 6M19 5q7 7 0 14',
 zap:'M14 2 4 14h7l-1 8 10-12h-7Z',
 alt:'M3 21h18M12 3v14M6 9l6-6 6 6'
}
export const icon=k=>'<svg viewBox="0 0 24 24"><path d="'+paths[k]+'"/></svg>'
document.querySelectorAll('[data-i]').forEach(e=>e.innerHTML=icon(e.dataset.i))
