resource "aws_s3_bucket_public_access_block" "x" {
  block_public_acls       = true
  restrict_public_buckets = true
}
resource "aws_s3_bucket" "x" {
  acl = "private"
}
