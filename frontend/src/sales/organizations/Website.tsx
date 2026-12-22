/** A website as a link, if it reads as a normal web address. */
export function Website({ address }: { address: string }) {
  const full = /^https?:\/\//i.test(address) ? address : `https://${address}`;
  if (/\s/.test(address) || !URL.canParse(full)) return <>{address}</>;
  return (
    <a href={full} target="_blank" rel="noreferrer">
      {address.replace(/^https?:\/\//i, '')}
    </a>
  );
}
