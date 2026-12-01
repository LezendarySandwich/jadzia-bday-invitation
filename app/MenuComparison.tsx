"use client";

import { useState } from "react";
import { restaurants, type Diet, type Meal, type Venue } from "./restaurantMenus";
import styles from "./menu.module.css";

type ComparisonProps = {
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

export default function MenuComparison({ vote, counts, busy, onVote }: ComparisonProps) {
  const [diet, setDiet] = useState<Diet>("vegetarian");

  return (
    <section className={styles.poll} aria-labelledby="poll-title">
      <div className={styles.intro}>
        <h2 id="poll-title" tabIndex={-1}>Help us choose where to celebrate.</h2>
        <p>Which table would you pick for Jadzia? We’re aiming for £50 per person. You can change your vote anytime.</p>
      </div>

      <div className={styles.menuBar}>
        <fieldset className={styles.filters}>
          <legend>Show meal ideas</legend>
          <div className={styles.segment}>
            {(["vegetarian", "nonvegetarian"] as const).map((choice) => (
              <label key={choice} className={diet === choice ? styles.active : undefined}>
                <input name="meal-preference" type="radio" value={choice} checked={choice === diet} onChange={() => setDiet(choice)} />
                {choice === "vegetarian" ? "Vegetarian" : "Meat & fish"}
              </label>
            ))}
          </div>
        </fieldset>
        <p className={styles.pricing}>Includes estimated 12.5% discretionary service. Drinks are extra.</p>
      </div>

      <div className={styles.cards}>
        {restaurants.map((restaurant) => {
          const selected = vote === restaurant.id;
          const meals = restaurant.meals[diet];
          const votes = counts[restaurant.id];
          const mapQuery = encodeURIComponent(restaurant.name + ", " + restaurant.address);
          return (
            <article key={restaurant.id} className={styles.card} aria-labelledby={restaurant.id + "-title"}>
              <img className={styles.photo} src={restaurant.photo} alt={restaurant.photoAlt} loading="lazy" width={940} height={552} />
              <div className={styles.cardBody}>
                <p className={styles.cuisine}>{restaurant.cuisine}</p>
                <h3 id={restaurant.id + "-title"}>{restaurant.name}</h3>
                <a className={styles.address} href={"https://www.google.com/maps/search/?api=1&query=" + mapQuery} target="_blank" rel="noreferrer">
                  <svg aria-hidden="true" width="15" height="17" viewBox="0 0 20 22" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <path d="M17 8.5c0 5.1-7 11.5-7 11.5S3 13.6 3 8.5a7 7 0 1 1 14 0Z" /><circle cx="10" cy="8.5" r="2.4" />
                  </svg>
                  {restaurant.address}
                </a>
                <div className={styles.voteRow}>
                  <button type="button" aria-label={selected ? "Your vote is for " + restaurant.name : "Vote for " + restaurant.name} aria-pressed={selected} disabled={busy} onClick={() => onVote(restaurant.id)} className={selected ? styles.voted : styles.vote}>
                    {selected && <span aria-hidden="true">✓ </span>}
                    {selected ? "Your choice" : "Vote for this table"}
                  </button>
                  <span className={styles.tally} aria-live="polite" aria-atomic="true">{votes} {votes === 1 ? "vote" : "votes"}<span className={styles.srOnly}> for {restaurant.name}</span></span>
                </div>
                <MealSuggestion meal={meals[0]} />
                <details key={diet} className={styles.details}>
                  <summary>More meal ideas <span aria-hidden="true" className={styles.plus} /></summary>
                  {meals.slice(1).map((meal) => <MealSuggestion key={meal.label} meal={meal} />)}
                </details>
                <p className={styles.sweet}><strong>Birthday dessert</strong> {restaurant.sweet}</p>
                <div className={styles.links}>
                  <a href={restaurant.menuUrl} target="_blank" rel="noreferrer">À la carte menu</a>
                  <a href={restaurant.branchUrl} target="_blank" rel="noreferrer">Restaurant</a>
                </div>
              </div>
            </article>
          );
        })}
      </div>
      <p className={styles.bottomNote}>Menu prices and table availability may change. We’ll confirm the time and restaurant once we’ve chosen together.</p>
    </section>
  );
}
