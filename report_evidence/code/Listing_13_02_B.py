    def get_child_by_id(child_id, user):
        """
        Retrieves a single child by primary key and verifies RBAC access rights.
        Raises PermissionDenied (403) if user has no authorization for this child.
        Raises Http404 if child does not exist.
        """
        child = get_object_or_404(Child.objects.select_related('parent'), pk=child_id)

        if not user or not user.is_authenticated:
            raise PermissionDenied("Authentication credentials were not provided.")

        # Administrator has universal access
        if user.role == User.Role.ADMINISTRATOR or user.is_staff or user.is_superuser:
            return child

        # Parent can only view their own child
        if user.role == User.Role.PARENT:
            if child.parent_id != user.id:
                raise PermissionDenied("You do not have permission to access another parent's child profile.")
            return child

        # Specialist can only view assigned child
        if user.role == User.Role.SPECIALIST:
            has_assignment = SpecialistChildAssignment.objects.filter(
                specialist=user,
                child=child,
                is_approved=True
            ).exists()
            if not has_assignment:
                raise PermissionDenied("You are not authorized to access this child's profile.")
            return child

        raise PermissionDenied("You do not have permission to access this child.")
