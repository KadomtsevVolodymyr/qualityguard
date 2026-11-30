import type { Review } from "../api/client";

export function ReviewList({ reviews }: { reviews: Review[] }) {
  return (
    <ul className="reviews">
      {reviews.map((review) => (
        <li key={review.id}>
          <strong>{review.author}</strong>
          <div dangerouslySetInnerHTML={{ __html: review.body }} />
        </li>
      ))}
    </ul>
  );
}
