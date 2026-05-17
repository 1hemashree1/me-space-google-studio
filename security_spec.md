# Nexus Security Specification

## Data Invariants
1. A **User** profile can only be created with the user's own `uid`.
2. A **Post** must have an `authorId` matching the creator's `uid`.
3. A **Service** listing is created as `pending` and only an `admin` can change its status to `approved`.
4. A **Booking** can only be created by an authenticated user and must include a valid `serviceId`.
5. **Chats** can only be accessed by users included in the `participants` array.
6. **Notifications** are private and can only be read by the `recipientId`.
7. **Admin** privileges are required to manage all services and user statuses.

## The Dirty Dozen (Attack Scenarios)
1.  **Identity Spoofing**: Attempt to create a user profile for someone else's `uid`.
2.  **Privilege Escalation**: A `member` tries to update their role to `admin`.
3.  **Bypassing Approval**: A service provider tries to set their own service status to `approved`.
4.  **Shadow Update**: Adding a field `isVerified: true` to a service listing.
5.  **Ghost Interaction**: Posting a comment with a fake `authorId`.
6.  **Unauthorised Read**: Reading someone else's direct messages.
7.  **Resource Poisoning**: Sending a 1MB string as a `displayName`.
8.  **Orphaned Booking**: Creating a booking for a service that doesn't exist.
9.  **Relational Sync Failure**: Deleting a post but keeping the comments (logical check).
10. **Query Scraping**: Listing all users and their PII (emails).
11. **Time Travel**: Setting a `createdAt` date in the future.
12. **Double Booking**: (Inherent logic, to be handled by app but blocked by rules if possible via existsAfter).
