"""Initial schema for the KazOilTrans platform.

Revision ID: 0001_initial
Revises:
Create Date: 2026-01-01 00:00:00

The migration is written with portable SQLAlchemy constructs so it runs on
PostgreSQL and SQLite alike (no native ENUM types, no server specific DDL).

The schema mirrors ``app/models`` exactly: every ``created_at`` column is
indexed and uniqueness is enforced through unique indexes (``unique=True`` +
``index=True`` on the model columns).
"""
from __future__ import annotations

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "0001_initial"
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

USER_ROLE = sa.Enum(
    "ADMIN",
    "EDITOR",
    name="userrole",
    native_enum=False,
    length=20,
    validate_strings=True,
)
INQUIRY_TYPE = sa.Enum(
    "WHOLESALE",
    "LOGISTICS",
    "GENERAL",
    name="inquirytype",
    native_enum=False,
    length=20,
    validate_strings=True,
)
INQUIRY_STATUS = sa.Enum(
    "NEW",
    "IN_PROGRESS",
    "COMPLETED",
    "REJECTED",
    name="inquirystatus",
    native_enum=False,
    length=20,
    validate_strings=True,
)
VERIFICATION_STATUS = sa.Enum(
    "VERIFIED",
    "UNVERIFIED",
    "PENDING",
    name="verificationstatus",
    native_enum=False,
    length=20,
    validate_strings=True,
)


def upgrade() -> None:
    # ------------------------------------------------------------------ users
    op.create_table(
        "users",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("email", sa.String(length=200), nullable=False),
        sa.Column("full_name", sa.String(length=200), nullable=False),
        sa.Column("hashed_password", sa.String(length=255), nullable=False),
        sa.Column("role", USER_ROLE, nullable=False),
        sa.Column("is_active", sa.Boolean(), nullable=False),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.Column("updated_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.PrimaryKeyConstraint("id", name="pk_users"),
    )
    op.create_index("ix_users_email", "users", ["email"], unique=True)
    op.create_index("ix_users_created_at", "users", ["created_at"], unique=False)

    # --------------------------------------------------------- refresh tokens
    op.create_table(
        "refresh_tokens",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("token_hash", sa.String(length=128), nullable=False),
        sa.Column("expires_at", sa.DateTime(), nullable=False),
        sa.Column("revoked_at", sa.DateTime(), nullable=True),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.ForeignKeyConstraint(
            ["user_id"], ["users.id"], name="fk_refresh_tokens_user_id_users", ondelete="CASCADE"
        ),
        sa.PrimaryKeyConstraint("id", name="pk_refresh_tokens"),
    )
    op.create_index(
        "ix_refresh_tokens_user_active", "refresh_tokens", ["user_id", "revoked_at"], unique=False
    )
    op.create_index("ix_refresh_tokens_user_id", "refresh_tokens", ["user_id"], unique=False)
    op.create_index(
        "ix_refresh_tokens_token_hash", "refresh_tokens", ["token_hash"], unique=True
    )
    op.create_index("ix_refresh_tokens_created_at", "refresh_tokens", ["created_at"], unique=False)

    # ----------------------------------------------------------- site settings
    op.create_table(
        "site_settings",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("company_name", sa.String(length=200), nullable=False),
        sa.Column("legal_name", sa.String(length=200), nullable=False),
        sa.Column("director", sa.String(length=200), nullable=True),
        sa.Column("registration_date", sa.Date(), nullable=True),
        sa.Column("main_activity", sa.Text(), nullable=True),
        sa.Column("activities", sa.JSON(), nullable=False),
        sa.Column("mission", sa.Text(), nullable=True),
        sa.Column("values", sa.JSON(), nullable=False),
        sa.Column("phone", sa.String(length=50), nullable=False),
        sa.Column("email", sa.String(length=200), nullable=False),
        sa.Column("address", sa.String(length=300), nullable=False),
        sa.Column("working_hours", sa.String(length=200), nullable=False),
        sa.Column("map_latitude", sa.Float(), nullable=True),
        sa.Column("map_longitude", sa.Float(), nullable=True),
        sa.Column("disclaimer", sa.Text(), nullable=True),
        sa.Column("is_demo", sa.Boolean(), nullable=False),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.Column("updated_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.PrimaryKeyConstraint("id", name="pk_site_settings"),
    )
    op.create_index("ix_site_settings_created_at", "site_settings", ["created_at"], unique=False)

    # --------------------------------------------------------------- services
    op.create_table(
        "services",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("title", sa.String(length=200), nullable=False),
        sa.Column("title_kk", sa.String(length=200), nullable=True),
        sa.Column("title_en", sa.String(length=200), nullable=True),
        sa.Column("slug", sa.String(length=200), nullable=False),
        sa.Column("summary", sa.Text(), nullable=True),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("image_url", sa.String(length=500), nullable=True),
        sa.Column("cta_text", sa.String(length=200), nullable=True),
        sa.Column("cta_url", sa.String(length=500), nullable=True),
        sa.Column("sort_order", sa.Integer(), nullable=False),
        sa.Column("is_published", sa.Boolean(), nullable=False),
        sa.Column("is_demo", sa.Boolean(), nullable=False),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.Column("updated_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.PrimaryKeyConstraint("id", name="pk_services"),
    )
    op.create_index(
        "ix_services_is_published_sort_order", "services", ["is_published", "sort_order"], unique=False
    )
    op.create_index("ix_services_is_published", "services", ["is_published"], unique=False)
    op.create_index("ix_services_slug", "services", ["slug"], unique=True)
    op.create_index("ix_services_created_at", "services", ["created_at"], unique=False)

    # ------------------------------------------------------- product categories
    op.create_table(
        "product_categories",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("name", sa.String(length=200), nullable=False),
        sa.Column("name_kk", sa.String(length=200), nullable=True),
        sa.Column("name_en", sa.String(length=200), nullable=True),
        sa.Column("slug", sa.String(length=200), nullable=False),
        sa.Column("code", sa.String(length=50), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("sort_order", sa.Integer(), nullable=False),
        sa.Column("is_demo", sa.Boolean(), nullable=False),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.Column("updated_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.PrimaryKeyConstraint("id", name="pk_product_categories"),
    )
    op.create_index(
        "ix_product_categories_code_sort_order",
        "product_categories",
        ["code", "sort_order"],
        unique=False,
    )
    op.create_index("ix_product_categories_code", "product_categories", ["code"], unique=True)
    op.create_index("ix_product_categories_slug", "product_categories", ["slug"], unique=True)
    op.create_index(
        "ix_product_categories_created_at", "product_categories", ["created_at"], unique=False
    )

    # --------------------------------------------------------------- products
    op.create_table(
        "products",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("name", sa.String(length=200), nullable=False),
        sa.Column("name_kk", sa.String(length=200), nullable=True),
        sa.Column("name_en", sa.String(length=200), nullable=True),
        sa.Column("slug", sa.String(length=200), nullable=False),
        sa.Column("category_id", sa.Integer(), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("image_url", sa.String(length=500), nullable=True),
        sa.Column("specs", sa.JSON(), nullable=False),
        sa.Column("is_published", sa.Boolean(), nullable=False),
        sa.Column("is_demo", sa.Boolean(), nullable=False),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.Column("updated_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.ForeignKeyConstraint(
            ["category_id"],
            ["product_categories.id"],
            name="fk_products_category_id_product_categories",
            ondelete="RESTRICT",
        ),
        sa.PrimaryKeyConstraint("id", name="pk_products"),
    )
    op.create_index(
        "ix_products_category_published", "products", ["category_id", "is_published"], unique=False
    )
    op.create_index("ix_products_category_id", "products", ["category_id"], unique=False)
    op.create_index("ix_products_is_published", "products", ["is_published"], unique=False)
    op.create_index("ix_products_slug", "products", ["slug"], unique=True)
    op.create_index("ix_products_created_at", "products", ["created_at"], unique=False)

    # --------------------------------------------------------------- stations
    op.create_table(
        "stations",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("name", sa.String(length=200), nullable=False),
        sa.Column("address", sa.String(length=300), nullable=True),
        sa.Column("city", sa.String(length=120), nullable=True),
        sa.Column("region", sa.String(length=120), nullable=True),
        sa.Column("latitude", sa.Float(), nullable=True),
        sa.Column("longitude", sa.Float(), nullable=True),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("image_url", sa.String(length=500), nullable=True),
        sa.Column("verification_status", VERIFICATION_STATUS, nullable=False),
        sa.Column("is_published", sa.Boolean(), nullable=False),
        sa.Column("is_demo", sa.Boolean(), nullable=False),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.Column("updated_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.PrimaryKeyConstraint("id", name="pk_stations"),
    )
    op.create_index(
        "ix_stations_city_region", "stations", ["city", "region"], unique=False
    )
    op.create_index("ix_stations_city", "stations", ["city"], unique=False)
    op.create_index(
        "ix_stations_published_verification",
        "stations",
        ["is_published", "verification_status"],
        unique=False,
    )
    op.create_index("ix_stations_region", "stations", ["region"], unique=False)
    op.create_index("ix_stations_is_published", "stations", ["is_published"], unique=False)
    op.create_index(
        "ix_stations_verification_status", "stations", ["verification_status"], unique=False
    )
    op.create_index("ix_stations_created_at", "stations", ["created_at"], unique=False)

    # ------------------------------------------------------------------ news
    op.create_table(
        "news_articles",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("title", sa.String(length=300), nullable=False),
        sa.Column("slug", sa.String(length=300), nullable=False),
        sa.Column("summary", sa.Text(), nullable=True),
        sa.Column("content", sa.Text(), nullable=True),
        sa.Column("image_url", sa.String(length=500), nullable=True),
        sa.Column("is_published", sa.Boolean(), nullable=False),
        sa.Column("published_at", sa.DateTime(), nullable=True),
        sa.Column("is_demo", sa.Boolean(), nullable=False),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.Column("updated_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.PrimaryKeyConstraint("id", name="pk_news_articles"),
    )
    op.create_index(
        "ix_news_articles_published_at",
        "news_articles",
        ["is_published", "published_at"],
        unique=False,
    )
    op.create_index("ix_news_articles_is_published", "news_articles", ["is_published"], unique=False)
    op.create_index("ix_news_articles_slug", "news_articles", ["slug"], unique=True)
    op.create_index("ix_news_articles_created_at", "news_articles", ["created_at"], unique=False)

    # -------------------------------------------------------------- inquiries
    op.create_table(
        "inquiries",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("type", INQUIRY_TYPE, nullable=False),
        sa.Column("status", INQUIRY_STATUS, nullable=False),
        sa.Column("contact_name", sa.String(length=150), nullable=False),
        sa.Column("company_name", sa.String(length=200), nullable=True),
        sa.Column("phone", sa.String(length=30), nullable=False),
        sa.Column("email", sa.String(length=200), nullable=False),
        sa.Column("product_type", sa.String(length=150), nullable=True),
        sa.Column("quantity", sa.Float(), nullable=True),
        sa.Column("message", sa.Text(), nullable=True),
        sa.Column("cargo_description", sa.Text(), nullable=True),
        sa.Column("pickup_location", sa.String(length=300), nullable=True),
        sa.Column("destination", sa.String(length=300), nullable=True),
        sa.Column("extra_info", sa.Text(), nullable=True),
        sa.Column("notes", sa.Text(), nullable=True),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.Column("updated_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.PrimaryKeyConstraint("id", name="pk_inquiries"),
    )
    op.create_index(
        "ix_inquiries_status_created_at", "inquiries", ["status", "created_at"], unique=False
    )
    op.create_index(
        "ix_inquiries_type_created_at", "inquiries", ["type", "created_at"], unique=False
    )
    op.create_index("ix_inquiries_status", "inquiries", ["status"], unique=False)
    op.create_index("ix_inquiries_type", "inquiries", ["type"], unique=False)
    op.create_index("ix_inquiries_created_at", "inquiries", ["created_at"], unique=False)

    # -------------------------------------------------------- inquiry history
    op.create_table(
        "inquiry_history",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("inquiry_id", sa.Integer(), nullable=False),
        sa.Column("from_status", INQUIRY_STATUS, nullable=True),
        sa.Column("to_status", INQUIRY_STATUS, nullable=False),
        sa.Column("note", sa.Text(), nullable=True),
        sa.Column("changed_by_id", sa.Integer(), nullable=True),
        sa.Column("changed_by_name", sa.String(length=200), nullable=True),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.ForeignKeyConstraint(
            ["inquiry_id"],
            ["inquiries.id"],
            name="fk_inquiry_history_inquiry_id_inquiries",
            ondelete="CASCADE",
        ),
        sa.ForeignKeyConstraint(
            ["changed_by_id"],
            ["users.id"],
            name="fk_inquiry_history_changed_by_id_users",
            ondelete="SET NULL",
        ),
        sa.PrimaryKeyConstraint("id", name="pk_inquiry_history"),
    )
    op.create_index(
        "ix_inquiry_history_inquiry_id", "inquiry_history", ["inquiry_id"], unique=False
    )
    op.create_index(
        "ix_inquiry_history_created_at", "inquiry_history", ["created_at"], unique=False
    )

    # ------------------------------------------------------- contact messages
    op.create_table(
        "contact_messages",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("name", sa.String(length=150), nullable=False),
        sa.Column("email", sa.String(length=200), nullable=False),
        sa.Column("phone", sa.String(length=30), nullable=True),
        sa.Column("subject", sa.String(length=200), nullable=True),
        sa.Column("message", sa.Text(), nullable=False),
        sa.Column("is_read", sa.Boolean(), nullable=False),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.PrimaryKeyConstraint("id", name="pk_contact_messages"),
    )
    op.create_index(
        "ix_contact_messages_is_read_created_at",
        "contact_messages",
        ["is_read", "created_at"],
        unique=False,
    )
    op.create_index("ix_contact_messages_is_read", "contact_messages", ["is_read"], unique=False)
    op.create_index(
        "ix_contact_messages_created_at", "contact_messages", ["created_at"], unique=False
    )

    # ----------------------------------------------------------- media assets
    op.create_table(
        "media_assets",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("filename", sa.String(length=255), nullable=False),
        sa.Column("url", sa.String(length=500), nullable=False),
        sa.Column("content_type", sa.String(length=100), nullable=False),
        sa.Column("size_bytes", sa.Integer(), nullable=False),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.PrimaryKeyConstraint("id", name="pk_media_assets"),
    )
    op.create_index("ix_media_assets_filename", "media_assets", ["filename"], unique=True)
    op.create_index("ix_media_assets_created_at", "media_assets", ["created_at"], unique=False)


def downgrade() -> None:
    op.drop_table("media_assets")
    op.drop_table("contact_messages")
    op.drop_table("inquiry_history")
    op.drop_table("inquiries")
    op.drop_table("news_articles")
    op.drop_table("stations")
    op.drop_table("products")
    op.drop_table("product_categories")
    op.drop_table("services")
    op.drop_table("site_settings")
    op.drop_table("refresh_tokens")
    op.drop_table("users")
