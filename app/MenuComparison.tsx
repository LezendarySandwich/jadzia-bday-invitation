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
  vote: Venue | null;
  counts: Record<Venue, number>;
  busy: boolean;
  onVote: (venue: Venue) => void;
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
      {perGuestPence > 5000 && <p className={styles.overBudget}>Above our £50 budget</p>}
      <dl className={styles.courses}>
        <dt>Starter</dt><dd>{meal.starter}</dd>
        <dt>Main</dt><dd>{meal.main}</dd>
        <dt>To finish</dt><dd>{meal.lastCourse}</dd>
      </dl>
      {meal.note && <p className={styles.note}>{meal.note}</p>}
    </div>
  );
}

export default function MenuComparison({ venue, onOpen, onClose, vote, counts, busy, onVote, feedback }: ComparisonProps) {
  const [diet, setDiet] = useState<Diet>("vegetarian");
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (venue && !element.open) element.showModal();
    if (!venue && element.open) element.close();
    if (venue) element.scrollTop = 0;
  }, [venue]);
  const restaurant = restaurants.find(item => item.id === venue);
  const meals = restaurant?.meals[diet] ?? [];
  const selected = venue !== null && vote === venue;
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
              <button type="button" aria-label={selected ? "Your vote is for "+restaurant.name : "Vote for "+restaurant.name} aria-pressed={selected}
                disabled={busy} onClick={()=>onVote(restaurant.id)} className={selected?styles.voted:styles.vote}>
                {selected ? "✓ Your choice" : "Vote for this table"}
              </button>
              <span className={styles.tally} aria-live="polite" aria-atomic="true">{counts[restaurant.id]} {counts[restaurant.id]===1?"vote":"votes"}</span>
            </div>
            {feedback}
            <p className={styles.sweet}><strong>Birthday dessert</strong>{restaurant.sweet}</p>
            <div className={styles.links}><a href={restaurant.menuUrl} target="_blank" rel="noreferrer">À la carte menu</a><a href={restaurant.branchUrl} target="_blank" rel="noreferrer">Restaurant</a></div>
          </div>
        </div>
        <div className={styles.food}>
          <h3>À la carte</h3>
          <p className={styles.budget}>Three courses, aiming for £50 per person.</p>
          <fieldset className={styles.filters}><legend>Show meal ideas</legend><div className={styles.segment}>
            {(["vegetarian","nonvegetarian"] as const).map(choice=><label key={choice} className={diet===choice?styles.active:undefined}>
              <input type="radio" name="meal-preference" value={choice} checked={diet===choice} onChange={()=>setDiet(choice)}/>
              {choice==="vegetarian"?"Vegetarian":"Meat & fish"}</label>)}
          </div></fieldset>
          <MealSuggestion meal={meals[0]}/>
          <details key={restaurant.id+diet} className={styles.details}><summary>More meal ideas <span aria-hidden="true" className={styles.plus}/></summary>
            {meals.slice(1).map(meal=><MealSuggestion key={meal.label} meal={meal}/>)}
          </details>
          <p className={styles.pricing}>Includes estimated 12.5% discretionary service. Drinks are extra.</p>
          <p className={styles.bottomNote}>Prices and availability can change. We’ll confirm the restaurant and time once we’ve chosen together.</p>
        </div>
      </div>
    </div>}
  </dialog>;
}
