"""add encrypted_meta to analysis_snapshots

Revision ID: d4c74ad8cbfe
Revises: d360b3e3c411
Create Date: 2026-11-28 00:00:00.000000

A small client-encrypted label next to each history entry, so the list
can show and order entries by when Instagram created the export without
downloading every full analysis. `encrypted_meta` is AES-GCM ciphertext
made in the browser with the same master key as `encrypted_blob` (today
it holds only the export date); `meta_iv` is its nonce. The server
never sees the export date. Both are nullable: entries saved before this
have none, and the client shows them as "Export date unknown". A check
keeps the pair together. See backend/app/snapshots/.

"""

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'd4c74ad8cbfe'
down_revision: str | None = 'd360b3e3c411'
branch_labels: str | tuple[str, ...] | None = None
depends_on: str | tuple[str, ...] | None = None


def upgrade() -> None:
    """Upgrade schema."""
    op.add_column(
        "analysis_snapshots", sa.Column("encrypted_meta", sa.Text(), nullable=True)
    )
    op.add_column("analysis_snapshots", sa.Column("meta_iv", sa.Text(), nullable=True))
    op.create_check_constraint(
        "ck_analysis_snapshots_meta_pair",
        "analysis_snapshots",
        "(encrypted_meta IS NULL) = (meta_iv IS NULL)",
    )


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_constraint(
        "ck_analysis_snapshots_meta_pair", "analysis_snapshots", type_="check"
    )
    op.drop_column("analysis_snapshots", "meta_iv")
    op.drop_column("analysis_snapshots", "encrypted_meta")
