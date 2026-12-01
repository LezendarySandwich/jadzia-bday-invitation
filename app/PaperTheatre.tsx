import { Bow } from "./Ornaments";

function Engraving({ mirrored = false }: { mirrored?: boolean }) {
  return <svg aria-hidden="true" className={"engraving" + (mirrored ? " mirrored" : "")}
    viewBox="0 0 100 126" fill="none" stroke="currentColor" strokeLinecap="round">
    <path strokeWidth="1.2" d="M8 114C5 77 12 43 38 22 56 8 77 7 92 8M11 80c5-21 19-35 38-43M21 48c-2-18 3-30 17-39M44 19c14 0 28 5 38 1"/>
    <g strokeWidth="1"><path d="M15 64c-10-9-11-19-6-24 6 4 8 14 6 24Zm5-12c11-1 19-7 20-16-10 2-18 8-20 16Zm6-22c-7-8-7-14-4-20 7 5 7 12 4 20Zm17-10c5-9 12-14 20-14-2 7-9 12-20 14Zm13 15c-1-5-7-8-14-7 3 6 8 8 14 7Z"/></g>
    <g fill="currentColor" stroke="none"><path d="m69 32 2 6 6 2-6 2-2 6-2-6-6-2 6-2Zm-39 44 1.4 4.4L36 82l-4.6 1.4L30 88l-1.4-4.6L24 82l4.6-1.6Z"/><circle cx="49" cy="52" r="1.6"/><circle cx="16" cy="94" r="1.4"/></g>
  </svg>;
}
export function PaperTheatre() {
  return <div className="painting">
    <div className="picture-window">
      <img src="/candlelit-table.webp" alt="A pink birthday cake, candlelit brass candlesticks and champagne coupes on a table draped with a lavender ribbon." width="1122" height="1402" fetchPriority="high"/>
    </div>
    <div className="stage-frame" aria-hidden="true"/>
    <Engraving/><Engraving mirrored/>
    <div className="title-ribbon"><span>A table for ten</span></div>
  </div>;
}

export function SupperSetting() {
  return <div aria-hidden="true" className="supper-setting">
    <div className="porcelain"/>
    <svg className="cutlery fork" viewBox="0 0 23 100" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
      <path d="M4 4v20c0 7 15 7 15 0V4M9 4v21m5-21v21m-2.5 5v35m0 0c-1 0-2 3-2 6v22c0 4 4 4 4 0V71c0-3-.8-6-2-6Z"/>
    </svg>
    <svg className="cutlery knife" viewBox="0 0 23 100" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
      <path d="M15 4C8 8 7 28 8 38l7 2V4Zm0 37v23m0 0c-2 0-3 3-3 6v23c0 4 5 4 5 0V70c0-3-.6-6-2-6Z"/>
    </svg>
  </div>;
}
export function Seal() {
  return <div className="wax-seal" aria-hidden="true"><Bow/></div>;
}
