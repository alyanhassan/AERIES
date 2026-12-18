const u = (id: string, w = 1600) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=80`;

export const FLEET_IMAGES = {
  light:         { src: u("1684838200888-192e2a163cc9"), alt: "A small white light jet on an airport tarmac", fallback: u("1734750358398-917f1da67c1f") },
  midsize:       { src: u("1684838200815-36eef38f353c"), alt: "A midsize private jet on the tarmac",        fallback: u("1663180396749-94b7f1d58802") },
  superMidsize:  { src: u("1770334618960-d246fc142297"), alt: "A super-midsize private jet parked on the apron", fallback: u("1783098269685-49990ec0f9c9") },
  heavy:         { src: u("1474302770737-173ee21bab63"), alt: "A large white private jet on the tarmac at golden hour", fallback: u("1772161166556-67d412d8ac76") },
};

export const ONBOARD_IMAGES = {
  cabin:  { src: u("1625513123245-fcb02d69ad12"), alt: "Tan leather seats with quilted stitching inside a private jet cabin", fallback: u("1768346564233-d71f37bd19b6") },
  table:  { src: u("1700811476970-2b42838f5f09"), alt: "A dining area on a private aircraft with a table and chairs", fallback: u("1661954864180-e61dea14208a") },
  quiet:  { src: u("1775214593108-5d577e88d219"), alt: "Airplane wing and engine seen through a cabin window at sunset", fallback: u("1507812984078-917a274065be") },
  window: { src: u("1488085061387-422e29b40080"), alt: "Golden-hour view from an airplane window", fallback: u("1545132147-d037e6c54cfd") },
};
