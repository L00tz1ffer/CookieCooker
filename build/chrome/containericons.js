// Container-Icons als Line-SVGs im Stil der nativen Icons.
// Die internen Original-SVGs sind fuer Extensions nicht zugreifbar,
// daher eigene Nachzeichnungen (24x24, currentColor).
// Keys = die 12 festen Icon-Namen der Container-API.

const CONTAINER_ICON_SVGS = {
    fingerprint: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M7 20v-6a5 5 0 0 1 10 0v6"/><path d="M9.5 20v-6a2.5 2.5 0 0 1 5 0v6"/><path d="M12 20v-5"/></svg>',
    briefcase: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2"/><path d="M3 13h18"/></svg>',
    dollar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v10"/><path d="M15 9.5c-.8-1-2-1.5-3-1.5-1.7 0-3 .9-3 2.5 0 3.5 6 1.8 6 5 0 1.6-1.3 2.5-3 2.5-1 0-2.2-.5-3-1.5"/></svg>',
    cart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4h2l2.4 12h10.4l2.2-8H7"/><circle cx="9.5" cy="20" r="1.4"/><circle cx="17" cy="20" r="1.4"/></svg>',
    circle: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/></svg>',
    gift: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="9" width="16" height="4"/><path d="M6 13v8h12v-8"/><path d="M12 9v12"/><path d="M12 9C12 6 10 4.5 8.5 4.5S7 6 8 7l4 2zm0 0c0-3 2-4.5 3.5-4.5S17 6 16 7l-4 2z"/></svg>',
    vacation: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21v-8"/><path d="M12 13c-3 0-5.5-1.5-6.5-4 2.5-.5 5 0 6.5 2 1.5-2 4-2.5 6.5-2-1 2.5-3.5 4-6.5 4z"/><path d="M8 21h8"/></svg>',
    food: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 18h16"/><path d="M5 18a7 7 0 0 1 14 0"/><path d="M12 11V9.5"/><circle cx="12" cy="8.5" r="1"/></svg>',
    fruit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="9" cy="17" r="3.5"/><circle cx="16" cy="15.5" r="3"/><path d="M9 13.5C10 10 12 7.5 16 6c1.5 2.5 1 5-.5 6.5"/></svg>',
    pet: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><ellipse cx="12" cy="16" rx="4" ry="3.2"/><circle cx="6.5" cy="11" r="1.6"/><circle cx="10" cy="8" r="1.6"/><circle cx="14.5" cy="8" r="1.6"/><circle cx="18" cy="11" r="1.6"/></svg>',
    tree: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l4.5 6h-2.8L17 14H7l3.3-5H7.5L12 3z"/><path d="M12 17v4"/></svg>',
    chill: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z"/><path d="M17 5l.7 1.8 1.8.7-1.8.7L17 10l-.7-1.8-1.8-.7 1.8-.7L17 5z"/></svg>'
};
