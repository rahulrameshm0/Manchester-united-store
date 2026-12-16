import { useSearchParams } from "react-router-dom";
import { Shop } from "../components/Shop";

export const Search = () => {
  const [searchParams] = useSearchParams();
  const query = searchParams.get("q") || "";

  return (
    <Shop
      eyebrow="Search"
      title={query ? `Results for “${query}”` : "Search the store"}
      subtitle={
        query
          ? "Showing products that match your search."
          : "Search for shirts, trainingwear, gifts and more."
      }
      searchQuery={query}
    />
  );
};
