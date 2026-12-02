"""Admin user management - restricted to ADMIN (contract section 6)."""

from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy.orm import Session

from app.core.deps import PaginationParams, pagination_params, require_admin
from app.db.session import get_db
from app.models.enums import UserRole
from app.models.user import User
from app.repositories.users import UserRepository
from app.schemas.admin import ResetPasswordRequest, UserCreate, UserUpdate
from app.schemas.auth import UserOut
from app.schemas.common import Page, build_page
from app.services import auth_service

router = APIRouter(prefix="/admin/users", tags=["admin-users"], dependencies=[Depends(require_admin)])


@router.get("", response_model=Page[UserOut], summary="List user accounts")
def list_users(
    params: PaginationParams = Depends(pagination_params),
    search: Optional[str] = Query(default=None, max_length=200),
    role: Optional[UserRole] = Query(default=None),
    db: Session = Depends(get_db),
) -> Page[UserOut]:
    repository = UserRepository(db)
    items = repository.list_users(
        search=search,
        role=role.value if role else None,
        offset=(params.page - 1) * params.page_size,
        limit=params.page_size,
    )
    total = repository.count_users(search=search, role=role.value if role else None)
    return build_page(
        [UserOut.model_validate(item) for item in items], total, params.page, params.page_size
    )


@router.post("", response_model=UserOut, status_code=status.HTTP_201_CREATED, summary="Create a user")
def create_user(payload: UserCreate, db: Session = Depends(get_db)) -> UserOut:
    user = auth_service.create_user(db, payload.model_dump())
    return UserOut.model_validate(user)


@router.get("/{user_id}", response_model=UserOut, summary="User detail")
def get_user(user_id: int, db: Session = Depends(get_db)) -> UserOut:
    user = UserRepository(db).get(user_id)
    if user is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    return UserOut.model_validate(user)


@router.patch("/{user_id}", response_model=UserOut, summary="Update a user")
def update_user(
    user_id: int,
    payload: UserUpdate,
    db: Session = Depends(get_db),
    acting_user: User = Depends(require_admin),
) -> UserOut:
    repository = UserRepository(db)
    user = repository.get(user_id)
    if user is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    updated = auth_service.update_user(db, user, payload.model_dump(exclude_unset=True))
    return UserOut.model_validate(updated)


@router.delete("/{user_id}", status_code=status.HTTP_204_NO_CONTENT, summary="Delete a user")
def delete_user(
    user_id: int,
    db: Session = Depends(get_db),
    acting_user: User = Depends(require_admin),
) -> Response:
    repository = UserRepository(db)
    user = repository.get(user_id)
    if user is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    auth_service.delete_user(db, user, acting_user)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post(
    "/{user_id}/reset-password",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Reset the password of a user",
)
def reset_password(
    user_id: int,
    payload: ResetPasswordRequest,
    db: Session = Depends(get_db),
) -> Response:
    repository = UserRepository(db)
    user = repository.get(user_id)
    if user is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    auth_service.reset_password(db, user, payload.new_password)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


__all__ = ["router"]
