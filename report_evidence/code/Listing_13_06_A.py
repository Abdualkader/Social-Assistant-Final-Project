        # Check if a real external API key is provided
        is_placeholder_key = (
            not api_key or
            'your_' in api_key.lower() or
            'placeholder' in api_key.lower() or
            api_key == 'test_api_key'
        )

        if not is_placeholder_key:
            try:
                if provider == 'openrouter':
                    return cls._call_openrouter_api(api_key, model_name, system_prompt, user_prompt)
                elif provider == 'gemini':
                    return cls._call_gemini_api(api_key, model_name, system_prompt, user_prompt)
                elif provider == 'openai':
                    return cls._call_openai_api(api_key, model_name, system_prompt, user_prompt)
            except Exception as e:
                logger.warning(f"External AI API call failed ({provider}): {type(e).__name__} - {e}. Using contextual fallback.")

        # Fallback to local context-aware guidance engine
        return cls._generate_contextual_fallback(child_context, parent_query)
