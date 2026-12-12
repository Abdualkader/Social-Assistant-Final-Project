        endpoint = "https://openrouter.ai/api/v1/chat/completions"
        primary_model = model_name or "openrouter/free"

        payload = {
            "model": primary_model,
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt}
            ],
            "temperature": 0.4,
            "max_tokens": 1000
        }

        req_data = json.dumps(payload).encode('utf-8')
        req = urllib.request.Request(
            endpoint,
            data=req_data,
            headers={
                "Content-Type": "application/json",
                "Authorization": f"Bearer {api_key}",
                "HTTP-Referer": "http://127.0.0.1:8000",
                "X-Title": "Social Assistant Platform for Parents of Children with ASD"
            }
        )

        with urllib.request.urlopen(req, timeout=25) as response:
            res_data = json.loads(response.read().decode('utf-8'))
            choices = res_data.get('choices', [])
            if choices:
                content = choices[0].get('message', {}).get('content')
                if content:
                    return content.strip()
