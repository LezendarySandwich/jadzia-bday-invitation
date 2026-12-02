// UNION counts each guest once per restaurant across both vote formats.
export const preferencesCte = `WITH preferences AS (
      SELECT token_hash, vote AS venue FROM guests WHERE vote IS NOT NULL AND rsvp = 'yes'
      UNION SELECT token_hash, venue FROM restaurant_votes
    )`;
