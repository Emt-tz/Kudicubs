/*
 * Every metric threshold of the School portal lives here, in one place.
 * The School Dashboard deck is a client discussion draft ("final metrics and thresholds to be agreed"),
 * so these are PROPOSED defaults for Jefferson to confirm or change. Nothing else in the code hard-codes them.
 */

/** A learner is "active" if they started a mission within this many days. */
export const ACTIVE_DAYS = 7;

/** A learner with no activity for this many days is listed as inactive in the engagement report. */
export const INACTIVE_DAYS = 14;

/** A class needs attention when less than this share of its learners were active in ACTIVE_DAYS. */
export const ATTENTION_MIN_PARTICIPATION = 0.5;

/** ...or when its weakest strand progress is below this share (needs ATTENTION_MIN_ATTEMPTS of evidence). */
export const ATTENTION_MIN_STRAND_PROGRESS = 0.4;

/** ...or when more than this share of its attempts are retries. */
export const ATTENTION_MAX_RETRY_RATE = 0.4;

/** Fewest attempts a class needs before strand or retry signals are trusted. */
export const ATTENTION_MIN_ATTEMPTS = 5;

/** A mission is a challenge point when at least CHALLENGE_MIN_ATTEMPTS attempts were made... */
export const CHALLENGE_MIN_ATTEMPTS = 3;
/** ...and at least this share of them ended in a retry or leaving early. */
export const CHALLENGE_MIN_STRUGGLE_RATE = 0.4;

/** Weeks shown in trends. */
export const WEEKS_SHOWN = 8;

/** Rows per page in the learner roster. */
export const ROSTER_PAGE_SIZE = 25;
