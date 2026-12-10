    def to_internal_value(self, data):
        if data is None or data == '':
            raise serializers.ValidationError("Intensity rating is required.")

        # String representation handling
        if isinstance(data, str):
            cleaned = data.strip().lower()
            mapping = {
                'low': 1,
                'mild': 1,
                'medium': 3,
                'moderate': 3,
                'high': 5,
                'severe': 5,
            }
            if cleaned in mapping:
                return mapping[cleaned]
            try:
                numeric_val = int(cleaned)
                if 1 <= numeric_val <= 5:
                    return numeric_val
            except ValueError:
                pass
            raise serializers.ValidationError(
                "Invalid intensity. Please choose Low, Medium, High, or a rating from 1 to 5."
            )

        if isinstance(data, (int, float)):
            int_val = int(data)
            if 1 <= int_val <= 5:
                return int_val
            raise serializers.ValidationError("Intensity rating must be between 1 and 5.")

        raise serializers.ValidationError("Intensity must be a valid integer (1-5) or text scale (Low, Medium, High).")
