# Bamby Childcare

[Open the website](https://woodsjasper.github.io/bambi/) · [Bamby on Facebook](https://www.facebook.com/profile.php?id=61591981316807)

A mobile-friendly preview of a local babysitting calendar. Parents can browse example hours for the next 90 days, select a continuous time slot, check an estimate and prepare a message for Facebook. The site does not send messages, reserve time, take payment or store enquiries.

## Editing the preview

- Open `index.html` in a browser or serve this directory using `python3 -m http.server 8000`. No build or package install is needed.
- Change `hourlyRate` in `booking.js` to update the estimate and the pricing panel. Update the fallback amounts in `index.html` for visitors with JavaScript disabled.
- Edit `schedule` in `booking.js` to change the example hours. Each row represents a day of the week, Sunday first. A pair such as `[16, 21.5]` means 16:00 to 21:30 in UK local time. An empty row means unavailable.
- The public site uses GitHub Pages from the root of `main`. Changes pushed there become public. Keep real families’ details and private schedules out of the repository.

The storytime photograph and fawn illustration were generated for this design. The photograph does not depict actual staff or clients. Fraunces and DM Sans are bundled with their licences in `assets/fonts`.
