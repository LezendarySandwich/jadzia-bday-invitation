export function Bow({className=""}:{className?:string}) {
  return <svg className={className} aria-hidden="true" viewBox="0 0 96 55" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round"><path d="M44 22C31 12 20 3 12 8 3 16 9 27 19 27c8 0 17-2 25-3M51 22C65 9 77 4 84 10c7 6 1 18-8 18-8 0-16-1-25-4"/><path d="M44 22c-14-4-22-5-29-4m36 5c13-7 21-9 28-8M44 25C38 38 30 42 17 43l6-6-8-2c12 2 22-2 29-10Zm7 0c2 11 11 20 25 23l-4-7 8-1c-13-2-23-7-29-15Z"/><path d="M45 21c2-2 4-2 6 .5 1 2 1 4-1 5.5-2 1-5 1-6-1s-1-4 1-5Z"/></svg>;
}
type IconName="calendar"|"clock"|"pin"|"check"|"heart"|"mail"|"link"|"plus";
export function Icon({name}:{name:IconName}) {
  const shapes = {
    calendar:<><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v5m10-5v5M3 11h18m-14 4h2m3 0h2"/></>,
    clock:<><circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/></>,
    pin:<><path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2.3"/></>,
    check:<path d="m5 12 4.4 4.4L19 7"/>,
    heart:<path d="M20 5.8c-2.3-2-5.8-1.3-8 1-2.2-2.3-5.7-3-8-1-3 2.8-2.1 6.2 1 9l7 6 7-6c3.1-2.8 4-6.2 1-9Z"/>,
    mail:<><rect x="2.5" y="5" width="19" height="14" rx="2"/><path d="m3 6 9 7 9-7"/></>,
    link:<><path d="m10 14 4-4m-6 2-2 2a3.5 3.5 0 1 0 5 5l3-3m2-4 2-2a3.5 3.5 0 0 0-5-5l-3 3"/></>,
    plus:<path d="M5 12h14M12 5v14"/>,
  };
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round">{shapes[name]}</svg>;
}
