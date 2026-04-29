/** Staff accounts and passwords.
 *
 *  Accounts are identified by email and can belong to several restaurants, so one restaurant's manager must never be able
 *  to take over an account another restaurant relies on:
 *  - managers can only add new emails, never attach an existing account (the operator does that from the command line);
 *  - a link a manager generates works only while the account belongs to that restaurant alone. */
