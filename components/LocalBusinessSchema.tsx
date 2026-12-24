export default function LocalBusinessSchema() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ComputerStore",
    name: "Marium Computer & Technology",
    image: "https://marium-online-shop.vercel.app/favicon.ico",
    telephone: "+8801873885519",
    address: {
      "@type": "PostalAddress",
      streetAddress: "Pouro Market",
      addressLocality: "Joypurhat",
      addressRegion: "Rajshahi",
      addressCountry: "BD",
    },
    areaServed: "Bangladesh",
    priceRange: "৳৳",
    sameAs: [],
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
    />
  );
}