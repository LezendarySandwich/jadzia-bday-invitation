"use client";

import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { restaurants, type Diet, type Meal, type Venue } from "./restaurantMenus";
import styles from "./menu.module.css";

type ComparisonProps = {
  venue: Venue | null;
  onOpen: (venue: Venue) => void;
  onClose: () => void;
  feedback: ReactNode;
  savedVote: { vote: Venue; selected: boolean } | null;
  votes: Venue[];
  counts: Record<Venue, number>;
  busy: boolean;
  onVote: (venue: Venue, selected: boolean) => void;
};

const pounds = new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" });

function MealSuggestion({ meal }: { meal: Meal }) {
  const perGuestPence = Math.round((meal.foodPence * 9) / (8 * (meal.guests ?? 1)));
  return (
    <div className={styles.meal}>
      <div className={styles.mealHeader}>
        <h4>{meal.label}</h4>
        <span className={styles.total}>
          {pounds.format(perGuestPence / 100)} <span>pp</span>
        </span>
      </div>
      <dl className={styles.courses}>
        <dt>Starter</dt><dd>{meal.starter}</dd>
        <dt>Main</dt><dd>{meal.main}</dd>
        <dt>To finish</dt><dd>{meal.lastCourse}</dd>
      </dl>
      {meal.note && <p className={styles.note}>{meal.note}</p>}
    </div>
  );
}

export default function MenuComparison({ venue, onOpen, onClose, votes, savedVote, counts, busy, onVote, feedback }: ComparisonProps) {
  const [diet, setDiet] = useState<Diet>("vegetarian");
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (venue && !element.open) element.showModal();
    if (!venue && element.open) element.close();
    if (venue) element.scrollTop = 0;
  }, [venue]);
  const banner = useRef<HTMLDivElement>(null);
  const lastAcknowledged = useRef(savedVote);
  useEffect(() => {
    if (lastAcknowledged.current === savedVote) return;
    lastAcknowledged.current = savedVote;
    if (!savedVote || venue !== savedVote.vote || !banner.current) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    banner.current.scrollIntoView({ block: "nearest", behavior: reduced ? "instant" : "smooth" });
    if (!savedVote.selected || reduced || !Element.prototype.animate) return;

    const animations = Array.from(banner.current.querySelectorAll<HTMLElement>("[data-foil]"), (fleck, i) => {
      const angle = Math.PI * (.07 + .86 * i / 15);
      const x = Math.cos(angle) * (50 + (i % 4) * 19);
      const y = -Math.sin(angle) * (24 + (i % 5) * 11);
      return fleck.animate([
        { transform: "translate(0, 0) scale(.4)", opacity: 0 },
        { transform: `translate(${x * .7}px, ${y}px) rotate(${i * 31}deg)`, opacity: 1, offset: .33 },
        { transform: `translate(${x}px, ${y + 52}px) rotate(${i * 31 + 95}deg)`, opacity: 0 },
      ], { duration: 1000 + (i % 4) * 100, delay: (i % 3) * 30, easing: "ease-out" });
    });
    return () => animations.forEach(animation => animation.cancel());
  }, [savedVote, venue]);

  const showConfirmation = votes.length > 0 || savedVote !== null;
  const votedRestaurant = restaurants.find(item => votes.includes(item.id));
  let acknowledgement = "Your RSVP is saved with no restaurant preference.";
  if (votes.length === 2) acknowledgement = "Your RSVP and votes for both restaurants are saved.";
  else if (votedRestaurant) acknowledgement = `Your RSVP and vote for ${votedRestaurant.name} are saved.`;
  const restaurant = restaurants.find(item => item.id === venue);
  const meals = restaurant?.meals[diet] ?? [];
  const selected = venue !== null && votes.includes(venue);
  return <dialog ref={dialog} className={styles.dialog} aria-labelledby="menu-name"
    onCancel={event => { event.preventDefault(); onClose(); }}
    onClick={event => {if(event.target === event.currentTarget) {
      const rect = event.currentTarget.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) onClose();
    }}}>
    {restaurant && <div className={styles.poll}>
      <div className={styles.toolbar}>
        <strong>Dinner menus</strong>
        <button type="button" onClick={onClose} autoFocus>Back to the table <span aria-hidden="true">×</span></button>
      </div>
      <nav aria-label="Choose a restaurant menu" className={styles.tabs}>
        {restaurants.map(item=><button key={item.id} type="button" onClick={()=>onOpen(item.id)} aria-pressed={item.id===venue}>{item.name}</button>)}
      </nav>
      <div className={styles.spread}>
        <div className={styles.flyleaf}>
          <img className={styles.photo} src={restaurant.photo} alt={restaurant.photoAlt} width={940} height={552}/>
          <div className={styles.info}>
            <p className={styles.cuisine}>{restaurant.cuisine}</p>
            <h2 id="menu-name">{restaurant.name}</h2>
            <a className={styles.address} href={"https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(restaurant.name+", "+restaurant.address)} target="_blank" rel="noreferrer">{restaurant.address}</a>
            <div className={styles.voteRow}>
              <button type="button" aria-label={selected ? "Remove vote for "+restaurant.name : "Vote for "+restaurant.name} aria-pressed={selected}
                disabled={busy} onClick={()=>onVote(restaurant.id, !selected)} className={selected?styles.voted:styles.vote}>
                {selected ? "Remove vote" : "Vote for this table"}
              </button>
              <span className={styles.tally} aria-live="polite" aria-atomic="true">{counts[restaurant.id]} {counts[restaurant.id]===1?"vote":"votes"}</span>
            </div>
            {feedback}
            <div ref={banner} className={showConfirmation ? styles.confirmation : undefined}>
              {showConfirmation && <span className={styles.foil} aria-hidden="true">
                {Array.from({ length: 16 }, (_, i) => <i key={i} data-foil="" />)}
              </span>}
              <div role="status" aria-atomic="true">
                {showConfirmation && <>
                  <strong className={styles.confirmTitle}>You’re all done!</strong>
                  <p>{acknowledgement}</p>
                </>}
              </div>
              {showConfirmation && <button type="button" className={styles.done} onClick={onClose}>Done</button>}
            </div>
            <div className={styles.links}><a href={restaurant.menuUrl} target="_blank" rel="noreferrer">À la carte menu</a><a href={restaurant.branchUrl} target="_blank" rel="noreferrer">Restaurant</a></div>
          </div>
        </div>
        <div className={styles.food}>
          <h3>Some meal ideas</h3>
          <fieldset className={styles.filters}><legend>Show meal ideas</legend><div className={styles.segment}>
            {(["vegetarian","nonvegetarian"] as const).map(choice=><label key={choice} className={diet===choice?styles.active:undefined}>
              <input type="radio" name="meal-preference" value={choice} checked={diet===choice} onChange={()=>setDiet(choice)}/>
              {choice==="vegetarian"?"Vegetarian":"Meat & fish"}</label>)}
          </div></fieldset>
          {meals.map(meal => <MealSuggestion key={meal.label} meal={meal} />)}
        </div>
      </div>
    </div>}
  </dialog>;
}
