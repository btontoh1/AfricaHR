const URL_SPLIT_PATTERN = /(https?:\/\/\S+)/g;
const URL_TEST_PATTERN = /^https?:\/\//;

// Some notifications (e.g. a billing invoice's Paystack checkout link) spell
// a URL out in plain body text rather than an in-app linkPath, since it
// points off-site - this makes that URL clickable wherever the body is
// rendered, instead of leaving it as inert text the reader has to copy by
// hand. Two separate patterns because a global regex's `.test()` carries
// `lastIndex` state across calls, which would make a shared one alternate
// matches incorrectly across this loop.
export function linkifyText(text: string): React.ReactNode[] {
  return text.split(URL_SPLIT_PATTERN).map((part, index) =>
    URL_TEST_PATTERN.test(part) ? (
      <a
        key={index}
        href={part}
        target="_blank"
        rel="noopener noreferrer"
        className="text-primary underline underline-offset-2"
      >
        {part}
      </a>
    ) : (
      part
    ),
  );
}
