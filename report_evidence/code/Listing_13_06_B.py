        if not user or not user.is_authenticated:
            raise PermissionDenied("Authentication credentials were not provided.")

        child = get_object_or_404(Child.objects.select_related('parent'), pk=child_id)
        cls.verify_child_access(user, child)

        sanitized_context = cls.get_sanitized_child_context(child)
        system_prompt = cls.build_system_prompt()
        user_prompt = cls.build_user_prompt(sanitized_context, parent_query)

        ai_response_text = cls.call_external_ai_api(
            system_prompt=system_prompt,
            user_prompt=user_prompt,
            child_context=sanitized_context,
            parent_query=parent_query
        )

        interaction = AIInteraction.objects.create(
            parent=user,
            child=child,
            parent_query=parent_query,
            ai_response=ai_response_text,
            child_context_snapshot=sanitized_context
        )

        return interaction
