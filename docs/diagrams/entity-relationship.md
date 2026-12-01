```mermaid
erDiagram
  AUTH_USERS ||--|| PROFILES : has
  PROFILES ||--o{ SEASONS : creates
  SEASONS ||--o{ EVENTS : contains
  SEASONS ||--o{ SCORING_RULES : defines
  SEASONS ||--o{ POINT_AWARDS : scopes
  SEASONS ||--o{ SEASON_STANDINGS : ranks
  SEASONS ||--o{ SEASON_FINAL_STANDINGS : archives
  EVENTS ||--o| TOURNAMENTS : specializes
  EVENTS ||--o{ EVENT_PARTICIPANTS : registers
  PROFILES ||--o{ EVENT_PARTICIPANTS : joins
  EVENTS ||--o{ POINT_AWARDS : generates
  TOURNAMENTS ||--o{ POINT_AWARDS : generates
  SCORING_RULES ||--o{ POINT_AWARDS : justifies
  PROFILES ||--o{ POINT_AWARDS : earns
  PROFILES ||--o{ ACTIVITY_LOGS : acts
  PROFILES ||--o{ MEMBER_ACHIEVEMENTS : earns
  ACHIEVEMENTS ||--o{ MEMBER_ACHIEVEMENTS : awarded
  PROFILES ||--o{ SEASON_STANDINGS : holds
```
