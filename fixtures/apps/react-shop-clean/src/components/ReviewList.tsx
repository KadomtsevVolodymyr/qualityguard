import DOMPurify from "dompurify";
import type { Review } from "../api/client";

export function ReviewList({ reviews }: { reviews: Review[] }) {
  if (reviews.length === 0) return <p>No reviews yet.</p>;
  return (
    <ul className="reviews">
      {reviews.map((review) => (
        <li key={review.id}>
          <strong>{review.author}</strong>
          <div dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(review.body) }} />
        </li>
      ))}
    </ul>
  );
}
