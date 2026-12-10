---
noSignup: true
layout: layouts/article.njk
title: "Disney deals and news for 2026 and 2027"
short: Deals and news
eyebrow: News
lead: "Current Disney offers for Walt Disney World, Disneyland and Disney Cruise Line, plus the news most likely to affect a 2027 trip."
crumbs: [["Home", "/"]]
permalink: /news/
section: news
researched: true
description: "Current Disney World, Disneyland and Disney Cruise Line deals, with travel dates and who qualifies, plus 2027 news: new hotels, closures and new ships."
faq:
  - q: "What Disney World deals are available for 2027?"
    a: "Disney's published 2027 offers include up to 25% off rooms in spring, a spring package offer, and special deals for Florida residents, Annual Passholders, military and Disney+ subscribers."
  - q: "How do I book a Disney deal?"
    a: "Call your travel agent, who can check which offers apply to your dates and book them for you, or book directly with Disney."
  - q: "When does Disney Lakeshore Lodge open?"
    a: "Disney says Disney Lakeshore Lodge opens July 1, 2027."
---
<div class="deal-cta card"><strong>Call your travel agent today to book these deals.</strong><p>Offers are limited and can change or sell out. A travel agent can check what applies to your dates and book it for you.</p></div>

## Current Disney deals

These are Disney's own published offers, summarized in plain English. Last checked {{ deals.checked }}.

{% for grp in deals.groups %}
### {{ grp.name }}

<div class="deal-grid">
{%- for d in grp.deals %}
<section class="card deal-card">
<h4>{{ d.title }}</h4>
<p>{{ d.what }}</p>
<dl><dt>Who</dt><dd>{{ d.who }}</dd><dt>When</dt><dd>{{ d.when }}</dd></dl>
{% if d.note %}<p class="deal-note">{{ d.note }}</p>{% endif %}
<a href="{{ d.url }}" rel="nofollow noopener" target="_blank">See Disney's offer details</a>
</section>
{%- endfor %}
</div>

[All {{ grp.name }} offers on Disney's site]({{ grp.source }})
{% endfor %}

<div class="deal-cta card"><strong>Call your travel agent today to book these deals.</strong><p>Discounts, dates and availability are set by Disney and can change at any time. Always confirm the final price before you book.</p></div>

## From the blog, December 1, 2026

- [Anaheim in 2027, Month by Month: When to Go for Every New Show](/blog/anaheim-2027-month-by-month/): official dates for the returning nighttime spectaculars, Bluey and Bingo, festivals and after-hours nights.
- [Two California Park Ticket Deals Just Dropped. Which One Fits Your Family?](/blog/disneyland-2027-ticket-deals/): the $249 SoCal 3-day Park Hopper compared with the 20% off 3- and 4-day one-park-per-day tickets, including the fine print.
- [Rainy Week in Orlando? What to Do When the Water Parks Shut Down](/blog/orlando-rainy-week-water-parks/): a backup plan while Blizzard Beach is weather-closed and Typhoon Lagoon is in refurbishment.

## 2027 news to know

### Disneyland Resort

- **The 2027 entertainment calendar is out.** A refreshed Remember… Dreams Come True and an updated classic World of Color return beginning February 19, 2027, for a limited time, along with a new Muppets projection at Carthay Circle. Magic Happens and a Bluey and Bingo meet-and-greet begin May 25. See the [month-by-month calendar](/blog/anaheim-2027-month-by-month/).
- **Two ticket offers went on sale December 1, 2026**, for visits from January 4 through May 27, 2027: a Southern California resident 3-day Park Hopper at $249, and 20% off 3-day ($340) and 4-day ($384) one-park-per-day tickets sold through travel advisors. Details and limits are in the [ticket-deals comparison](/blog/disneyland-2027-ticket-deals/).

### Walt Disney World

- **Water parks:** As of December 1, 2026, Blizzard Beach is listed closed today after also being listed closed November 30. Typhoon Lagoon remains in refurbishment and, Disney says, reopens January 27, 2027, when Blizzard Beach closes for its own refurbishment. See the [rainy-week backup plan](/blog/orlando-rainy-week-water-parks/).
- **Disney Lakeshore Lodge opens July 1, 2027.** The new Deluxe resort sits on Bay Lake, with boats to Magic Kingdom. It's bookable now.
- **The Skyliner closes January 24 to 30, 2027** for refurbishment. Disney is running buses instead. If you're staying at Pop Century, Art of Animation, Caribbean Beach or Riviera that week, allow extra time.
- **Early Theme Park Entry and Extended Evening Hours** continue through 2027, Disney says.
- **New lands are on the way.** Animal Kingdom's Tropical Americas is expected in 2027. Check Disney's site for dates before you plan around it.

### Disney Cruise Line

- **Disney Believe**, the newest ship, sets sail on **December 18, 2027**.
- **Fall 2027 and spring 2028 itineraries are out.** They include Disney's first Bermuda cruise on the Fantasy, a New York season on the Wish, and Panama Canal crossings on the Magic. See each **[ship's page](/cruises/)** for the full list.
- **Disney Destiny moves to Port Canaveral** in late 2027, so it's easy to pair with Walt Disney World.

### Universal Orlando

- **Epic Universe** is open, with **Helios Grand** right next to it and **Stella Nova** connected by a walking path. See our **[Universal Orlando hotel guide](/universal-orlando/)**.

Always confirm dates on Disney's or Universal's own site before you book.
