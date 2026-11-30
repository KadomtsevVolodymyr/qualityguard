resource "aws_s3_bucket" "uploads" {
  bucket = "uploads-prod"
  acl    = "public-read"
}
resource "aws_s3_bucket_public_access_block" "uploads" {
  bucket                  = "uploads-prod"
  block_public_acls       = false
  restrict_public_buckets = false
}
