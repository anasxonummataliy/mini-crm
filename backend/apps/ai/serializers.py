from rest_framework import serializers


class AiMessageSerializer(serializers.Serializer):
    role = serializers.ChoiceField(choices=("user", "assistant"))
    content = serializers.CharField(max_length=4000, allow_blank=False)


class AiChatRequestSerializer(serializers.Serializer):
    messages = AiMessageSerializer(many=True, allow_empty=False)
    page_context = serializers.JSONField(required=False, default=dict)


class AiChatResponseSerializer(serializers.Serializer):
    reply = serializers.CharField()
    model = serializers.CharField()
    using_gemini = serializers.BooleanField()
